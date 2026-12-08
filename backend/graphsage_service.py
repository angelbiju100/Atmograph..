
from pathlib import Path

import numpy as np
import pandas as pd
import torch
import torch.nn as nn
import torch.nn.functional as F

from torch_geometric.nn import SAGEConv


# --------------------------------------------------
# PATHS AND CONFIGURATION
# --------------------------------------------------

ROOT = Path(__file__).resolve().parents[1]

PROCESSED_DIR = ROOT / "ml" / "data" / "processed"
MODEL_PATH = ROOT / "ml" / "models" / "graphsage_link_prediction.pt"

DEVICE = torch.device("cpu")


# --------------------------------------------------
# GRAPHSAGE ENCODER
# Must match train_graphsage.py exactly
# --------------------------------------------------

class GraphSAGE(nn.Module):

    def __init__(
        self,
        input_channels,
        hidden_channels,
        embedding_channels
    ):
        super().__init__()

        self.conv1 = SAGEConv(
            input_channels,
            hidden_channels,
            aggr="mean"
        )

        self.conv2 = SAGEConv(
            hidden_channels,
            embedding_channels,
            aggr="mean"
        )

    def forward(self, x, edge_index):

        x = self.conv1(x, edge_index)
        x = F.relu(x)

        x = F.dropout(
            x,
            p=0.3,
            training=self.training
        )

        x = self.conv2(x, edge_index)

        return x


# --------------------------------------------------
# DIRECTED LINK DECODER
# Must match train_graphsage.py exactly
# --------------------------------------------------

class DirectedLinkDecoder(nn.Module):

    def __init__(self, embedding_channels):
        super().__init__()

        self.source_projection = nn.Linear(
            embedding_channels,
            embedding_channels,
            bias=False
        )

        self.target_projection = nn.Linear(
            embedding_channels,
            embedding_channels,
            bias=False
        )

    def forward(self, embeddings, edges):

        source_embeddings = self.source_projection(
            embeddings[edges[:, 0]]
        )

        target_embeddings = self.target_projection(
            embeddings[edges[:, 1]]
        )

        scores = (
            source_embeddings * target_embeddings
        ).sum(dim=1)

        return scores


# --------------------------------------------------
# SERVICE
# --------------------------------------------------

class GraphSAGEPredictionService:

    def __init__(self):

        self.loaded = False

        self.encoder = None
        self.decoder = None

        self.features = None
        self.edge_index = None

        self.node_ids = None
        self.node_to_index = None

        self.embeddings = None

    def load(self):

        if self.loaded:
            return

        required_files = [
            PROCESSED_DIR / "node_features.npy",
            PROCESSED_DIR / "train_edges.npy",
            PROCESSED_DIR / "node_feature_ids.csv",
            MODEL_PATH
        ]

        for file_path in required_files:
            if not file_path.exists():
                raise FileNotFoundError(
                    f"Required GraphSAGE file not found: {file_path}"
                )

        # Load processed features
        features = np.load(
            PROCESSED_DIR / "node_features.npy"
        ).copy()

        train_edges = np.load(
            PROCESSED_DIR / "train_edges.npy"
        )

        node_data = pd.read_csv(
            PROCESSED_DIR / "node_feature_ids.csv"
        )

        node_ids = node_data["id"].astype(str).tolist()

        # Recalculate degree features exactly as training did
        num_nodes = features.shape[0]

        train_in_degree = np.zeros(
            num_nodes,
            dtype=np.float32
        )

        train_out_degree = np.zeros(
            num_nodes,
            dtype=np.float32
        )

        np.add.at(
            train_out_degree,
            train_edges[:, 0],
            1
        )

        np.add.at(
            train_in_degree,
            train_edges[:, 1],
            1
        )

        features[:, -2] = np.log1p(train_in_degree)
        features[:, -1] = np.log1p(train_out_degree)

        # Load checkpoint
        checkpoint = torch.load(
            MODEL_PATH,
            map_location=DEVICE,
            weights_only=False
        )

        # Reconstruct model
        self.encoder = GraphSAGE(
            input_channels=checkpoint["input_channels"],
            hidden_channels=checkpoint["hidden_channels"],
            embedding_channels=checkpoint["embedding_channels"]
        )

        self.decoder = DirectedLinkDecoder(
            checkpoint["embedding_channels"]
        )

        self.encoder.load_state_dict(
            checkpoint["encoder_state_dict"]
        )

        self.decoder.load_state_dict(
            checkpoint["decoder_state_dict"]
        )

        self.encoder.to(DEVICE).eval()
        self.decoder.to(DEVICE).eval()

        # Prepare tensors
        self.features = torch.tensor(
            features,
            dtype=torch.float32,
            device=DEVICE
        )

        self.edge_index = torch.tensor(
            train_edges.T,
            dtype=torch.long,
            device=DEVICE
        )

        # Preserve exact node mapping
        self.node_ids = node_ids

        self.node_to_index = {
            node_id: index
            for index, node_id in enumerate(node_ids)
        }

        # Generate embeddings once
        with torch.no_grad():

            self.embeddings = self.encoder(
                self.features,
                self.edge_index
            )

        self.loaded = True

        print("GraphSAGE prediction service loaded.")
        print("Nodes:", len(self.node_ids))
        print("Training edges:", train_edges.shape[0])
        print("Embedding shape:", tuple(self.embeddings.shape))

    def predict(self, source_id, target_id):

        self.load()

        source_id = str(source_id)
        target_id = str(target_id)

        if source_id not in self.node_to_index:
            raise ValueError(
                f"Unknown source node: {source_id}"
            )

        if target_id not in self.node_to_index:
            raise ValueError(
                f"Unknown target node: {target_id}"
            )

        source_index = self.node_to_index[source_id]
        target_index = self.node_to_index[target_id]

        edge = torch.tensor(
            [[source_index, target_index]],
            dtype=torch.long,
            device=DEVICE
        )

        with torch.no_grad():

            logit = self.decoder(
                self.embeddings,
                edge
            )

            probability = torch.sigmoid(logit).item()

        return {
            "source_id": source_id,
            "target_id": target_id,
            "predicted_link_probability": round(
                probability, 6
            ),
            "model": "GraphSAGE",
            "prediction_type": "directed_link_prediction",
            "interpretation": (
                "Experimental model score for a directed connection, "
                "not a disruption probability."
            )
        }


# --------------------------------------------------
# SHARED SERVICE INSTANCE
# --------------------------------------------------

graphsage_service = GraphSAGEPredictionService()
