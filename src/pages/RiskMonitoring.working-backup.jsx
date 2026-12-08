import NodeInvestigation from "../components/NodeInvestigation";
import VisualNetworkExplorer from "../components/VisualNetworkExplorer";
import { useState, useEffect } from "react";
import {
  getNetworkSummary,
  getTopNodes,
  getNodeNeighbors,
} from "../services/networkApi";
import {
  AlertTriangle,
  ShieldAlert,
  Activity,
  TrendingUp,
  Search,
} from "lucide-react";
import DisruptionSimulator from "../components/DisruptionSimulator";

function RiskMonitoring() {
  const [searchTerm, setSearchTerm] = useState("");
  const [riskFilter, setRiskFilter] = useState("All");
  const [selectedEntity, setSelectedEntity] = useState(null);
  const [networkSummary, setNetworkSummary] = useState(null);
  const [criticalNodes, setCriticalNodes] = useState([]);
const [monitoredNodes, setMonitoredNodes] = useState([]);
const [nodeNeighbors, setNodeNeighbors] = useState(null);
const [neighborsLoading, setNeighborsLoading] = useState(false);
const [neighborsError, setNeighborsError] = useState("");
  const [networkLoading, setNetworkLoading] = useState(true);
  const [networkError, setNetworkError] = useState("");

  useEffect(() => {
    const fetchNetworkData = async () => {
      try {
        setNetworkLoading(true);
        setNetworkError("");

        const [summary, topNodes] = await Promise.all([
  getNetworkSummary(),
  getTopNodes("betweenness", 50),
]);

setNetworkSummary(summary);
setMonitoredNodes(topNodes.nodes || []);
setCriticalNodes((topNodes.nodes || []).slice(0, 5));
      } catch (error) {
        console.error("Network API error:", error);
        setNetworkError(
          "Unable to load live network intelligence. Check whether the backend is running."
        );
      } finally {
        setNetworkLoading(false);
      }
    };

    fetchNetworkData();
  }, []);

  
const totalMonitored = monitoredNodes.length;

const locations = [
  ...new Set(monitoredNodes.map((node) => node.location).filter(Boolean)),
].sort();

const filteredEntities = monitoredNodes.filter((node) => {
  const search = searchTerm.trim().toLowerCase();

  const matchesSearch =
    node.id?.toLowerCase().includes(search) ||
    node.location?.toLowerCase().includes(search) ||
    node.products?.toLowerCase().includes(search);

  const matchesLocation =
    riskFilter === "All" || node.location === riskFilter;

  return matchesSearch && matchesLocation;
});

const sortedEntities = [...filteredEntities].sort(
  (a, b) => Number(b.betweenness || 0) - Number(a.betweenness || 0)
);

const filteredCount = filteredEntities.length;

const filteredPercentage =
  totalMonitored > 0
    ? Math.round((filteredCount / totalMonitored) * 100)
    : 0;

useEffect(() => {
  if (!selectedEntity) {
    setNodeNeighbors(null);
    return;
  }

  const fetchNeighbors = async () => {
    try {
      setNeighborsLoading(true);
      setNeighborsError("");

      const data = await getNodeNeighbors(selectedEntity.id);
      setNodeNeighbors(data);
    } catch (error) {
      console.error("Node neighbors error:", error);
      setNeighborsError("Unable to load this node's network connections.");
      setNodeNeighbors(null);
    } finally {
      setNeighborsLoading(false);
    }
  };

  fetchNeighbors();
}, [selectedEntity]);


  return (
    <div className="risk-monitoring-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">ANALYTICS / RISK MONITORING</p>
          <h1>Risk Monitoring</h1>
          <p className="subtitle">
            Monitor supply-chain vulnerabilities and identify
            high-risk entities across your network.
          </p>
        </div>
      </div>

      <div className="risk-overview-grid">
</div>
<div className="risk-table-section">
  <div className="risk-table-heading">
    <div>
      <h2>Live Network Intelligence</h2>
      <p>Real structural metrics from the AnonNet supply-chain network.</p>
    </div>
    <span className="live-tag">LIVE API DATA</span>
  </div>

  {networkLoading ? (
    <p>Loading network intelligence...</p>
  ) : networkError ? (
    <p>{networkError}</p>
  ) : networkSummary ? (
    <>
     
<div className="risk-overview-grid">

  <div className="risk-overview-card total">
    <div className="risk-card-top">
      <span>Monitored Nodes</span>
      <Activity size={20} />
    </div>
    <h2>{totalMonitored}</h2>
    <p>Top 50 nodes ranked by betweenness</p>
  </div>

  <div className="risk-overview-card total">
    <div className="risk-card-top">
      <span>Locations Represented</span>
      <TrendingUp size={20} />
    </div>
    <h2>{locations.length}</h2>
    <p>Distinct locations in the shortlist</p>
  </div>

  <div className="risk-overview-card medium">
    <div className="risk-card-top">
      <span>Highest Betweenness</span>
      <Activity size={20} />
    </div>
    <h2>
      {criticalNodes.length
        ? Number(criticalNodes[0].betweenness).toFixed(4)
        : "—"}
    </h2>
    <p>Top-ranked node's centrality</p>
  </div>

  <div className="risk-overview-card total">
    <div className="risk-card-top">
      <span>Highest Node Degree</span>
      <TrendingUp size={20} />
    </div>
    <h2>
      {criticalNodes.length
        ? criticalNodes[0].total_degree
        : "—"}
    </h2>
    <p>Total incoming and outgoing connections</p>
  </div>


        <div className="risk-overview-card total">
          <div className="risk-card-top">
            <span>Network Connections</span>
            <TrendingUp size={20} />
          </div>
          <h2>{networkSummary.total_edges.toLocaleString()}</h2>
          <p>Directed connections</p>
        </div>

        <div className="risk-overview-card medium">
          <div className="risk-card-top">
            <span>Average In-degree</span>
            <Activity size={20} />
          </div>
          <h2>{networkSummary.average_in_degree}</h2>
          <p>Average incoming connections</p>
        </div>

        <div className="risk-overview-card medium">
          <div className="risk-card-top">
            <span>Average Out-degree</span>
            <Activity size={20} />
          </div>
          <h2>{networkSummary.average_out_degree}</h2>
          <p>Average outgoing connections</p>
        </div>
      </div>

      <h3>Top 5 Structurally Critical Nodes</h3>
      <p>Ranked by betweenness centrality.</p>

      <div className="risk-table-wrapper">
        <table className="risk-table">
         <thead>
  <tr>
    <th>Node ID</th>
    <th>Location</th>
    <th>In-degree</th>
    <th>Out-degree</th>
    <th>Total Degree</th>
    <th>Betweenness</th>
    <th>PageRank</th>
  </tr>
</thead>


<tbody>
  {sortedEntities.length > 0 ? (
    sortedEntities.map((entity) => (
      <tr
        key={entity.id}
        className="clickable-risk-row"
        onClick={() => setSelectedEntity(entity)}
      >
        <td className="entity-name">{entity.id}</td>
        <td>Network Node</td>
        <td>{entity.location || "Unknown"}</td>
        <td>{Number(entity.betweenness || 0).toFixed(6)}</td>
        <td>{entity.total_degree ?? "N/A"}</td>
        <td>{Number(entity.pagerank || 0).toFixed(6)}</td>
      </tr>
    ))
  ) : (
    <tr>
      <td colSpan="6" className="empty-risk">
        No matching nodes found.
      </td>
    </tr>
  )}
</tbody>
        </table>
      </div>

      <p>
        Weakly connected components:{" "}
        <strong>{networkSummary.weakly_connected_components}</strong>
        {" · "}
        Largest component:{" "}
        <strong>{networkSummary.largest_component_size}</strong>
        {" · "}
        Self-loops: <strong>{networkSummary.self_loops}</strong>
      </p>
    </>
  ) : null}
</div>
      
<div className="risk-table-section">

  <div className="risk-table-heading">
    <div>
      <h2>Structurally Critical Nodes</h2>
<p>Explore the most structurally important nodes in the supply-chain network.</p>
    </div>
    <span className="live-tag">LIVE NETWORK DATA</span>
  </div>
  <div className="risk-filter-summary">
  <div>
    <strong>{filteredCount}</strong>
    <span>
      {riskFilter === "All" ? "Total matching entities" : `${riskFilter} location nodes`}
    </span>
  </div>

  <div className="risk-filter-progress">
    <div className="risk-filter-progress-track">
      <div
        className="risk-filter-progress-fill"
        style={{ width: `${filteredPercentage}%` }}
      ></div>
    </div>
    <span>{filteredPercentage}% of monitored entities</span>
  </div>
</div>

  <div className="risk-table-controls">
    <div className="risk-search">
      <Search size={18} />
      <input
        type="text"
        placeholder="Search node ID, location or product..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />
    </div>

    <select
  value={riskFilter}
  onChange={(e) => setRiskFilter(e.target.value)}
>
  <option value="All">All Locations</option>
  {locations.map((location) => (
    <option key={location} value={location}>
      {location}
    </option>
  ))}
</select>
  </div>

  <div className="risk-table-wrapper">
    <table className="risk-table">
     <thead>
  <tr>
    <th>Node ID</th>
    <th>Node Type</th>
    <th>Location</th>
    <th>Betweenness</th>
    <th>Total Degree</th>
    <th>PageRank</th>
  </tr>
</thead>

     
<tbody>
  {filteredEntities.length > 0 ? (
    sortedEntities.map((entity) => (
      <tr
        key={entity.id}
        className="clickable-risk-row"
        onClick={() => setSelectedEntity(entity)}
      >
        <td className="entity-name">{entity.name}</td>

        <td>{entity.type}</td>

        <td>{entity.location}</td>

        <td>
          {Number(entity.betweenness || 0).toFixed(6)}
        </td>

        <td>
          {entity.total_degree ?? "N/A"}
        </td>

        <td>{entity.disruption}</td>
      </tr>
    ))
  ) : (
    <tr>
      <td colSpan="6" className="empty-risk">
        No matching entities found.
      </td>
    </tr>
  )}
</tbody>

    </table>
  </div>

  <div className="risk-table-footer">
    Showing {filteredEntities.length} of {totalMonitored} entities
  </div>

{selectedEntity && (
  <div className="risk-details-panel">

    <div className="risk-details-header">
      <div>
        <p className="eyebrow">NODE / STRUCTURAL INVESTIGATION</p>
        <h2>{selectedEntity.id}</h2>
        <p>Location: {selectedEntity.location || "Unknown"}</p>
      </div>

      <button
        className="close-risk-details"
        onClick={() => setSelectedEntity(null)}
      >
        ✕
      </button>
    </div>

    <div className="risk-details-content">

        <div className="risk-score-box">
  <span>Network Metrics</span>

  <h3>In-degree: {selectedEntity.in_degree}</h3>
  <h3>Out-degree: {selectedEntity.out_degree}</h3>
  <h3>Total degree: {selectedEntity.total_degree}</h3>

  <h3>
    Betweenness: {Number(selectedEntity.betweenness || 0).toFixed(6)}
  </h3>

  <h3>
    PageRank: {Number(selectedEntity.pagerank || 0).toFixed(6)}
  </h3>
</div>

     <div className="risk-info-box">
  <span>Associated Products</span>
  <h3>
    {selectedEntity.products || "No product information available"}
  </h3>
  <p>Product information associated with this network node.</p>
</div>

      <div className="risk-info-box">
  <span>Structural Importance</span>
  <h3>Network centrality</h3>
  <p>
    Betweenness and degree metrics describe this node's structural
    position in the supply-chain network. They do not represent
    confirmed disruptions or predicted losses.
  </p>
</div>

    </div>

<div className="downstream-impact-section">
  <div className="downstream-impact-heading">
    <div>
      <span>NETWORK INTELLIGENCE</span>
      <h3>Network Connections</h3>
      <p>  Incoming and outgoing connections associated with this node.
  Connections do not imply an active disruption.</p>
    </div>
</div>
    <div className="impact-count-badge">
  {nodeNeighbors
    ? `${nodeNeighbors.incoming_count + nodeNeighbors.outgoing_count} connections`
    : "Connections"}
</div>

{neighborsLoading ? (
  <p>Loading network connections...</p>
) : neighborsError ? (
  <p>{neighborsError}</p>
) : nodeNeighbors ? (
  <>
    <div className="downstream-impact-summary">
      <div>
        <strong>{nodeNeighbors.incoming_count}</strong>
        <span>Incoming connections</span>
      </div>
      <div>
        <strong>{nodeNeighbors.outgoing_count}</strong>
        <span>Outgoing connections</span>
      </div>
    </div>

    <h4>Incoming Connections</h4>
    <div className="downstream-entity-list">
      {nodeNeighbors.incoming_neighbors.slice(0, 10).map((node) => (
        <div className="downstream-entity" key={node.id}>
          <div>
            <strong>{node.id}</strong>
            <span>{node.location || "Unknown location"}</span>
            {node.products && <span>{node.products}</span>}
          </div>
        </div>
      ))}
    </div>

    <h4>Outgoing Connections</h4>
    <div className="downstream-entity-list">
      {nodeNeighbors.outgoing_neighbors.slice(0, 10).map((node) => (
        <div className="downstream-entity" key={node.id}>
          <div>
            <strong>{node.id}</strong>
            <span>{node.location || "Unknown location"}</span>
            {node.products && <span>{node.products}</span>}
          </div>
        </div>
      ))}
    </div>
  </>
) : (
  <p>Select a node to view its network connections.</p>
)}
</div>
 </div>
)}


</div>
<DisruptionSimulator />
<NodeInvestigation />
<VisualNetworkExplorer />

    </div>
  );
}

export default RiskMonitoring;
