import React, { useState, useEffect, useCallback } from 'react';
import { getDashboardMetrics, getFlowPerformance, getBusinessUnits } from '../services/api';

function MetricCard({ title, value, subtitle, trend, isError }) {
    return (
        <div className={`metric-card ${isError ? 'error' : ''}`}>
            <div className="metric-title">{title}</div>
            <div className="metric-value">{value}</div>
            {subtitle && <div className="metric-subtitle">{subtitle}</div>}
            {trend !== undefined && (
                <div className={`metric-trend ${trend >= 0 ? 'positive' : 'negative'}`}>
                    {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
                </div>
            )}
        </div>
    );
}

function FlowPerformanceTable({ flows }) {
    if (!flows || flows.length === 0) return <div className="no-data">No flow data available</div>;

    return (
        <div className="flow-table-container">
            <table className="flow-table">
                <thead>
                    <tr>
                        <th>Flow Name</th>
                        <th>Executions</th>
                        <th>Errors</th>
                        <th>Error Rate</th>
                    </tr>
                </thead>
                <tbody>
                    {flows.map((flow, index) => (
                        <tr key={index} className={flow.errorRate > 10 ? 'high-error' : ''}>
                            <td title={flow.flowName}>{(flow.flowName || 'Unknown').substring(0, 30)}</td>
                            <td>{flow.totalExecutions}</td>
                            <td>{flow.errorCount}</td>
                            <td>
                                <span className={`error-rate ${flow.errorRate > 10 ? 'high' : flow.errorRate > 5 ? 'medium' : 'low'}`}>
                                    {flow.errorRate}%
                                </span>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function Dashboard() {
    const [metrics, setMetrics] = useState(null);
    const [flowPerf, setFlowPerf] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [businessUnits, setBusinessUnits] = useState([]);
    const [selectedBusinessUnit, setSelectedBusinessUnit] = useState('');

    const loadData = useCallback(() => {
        setIsLoading(true);
        setError(null);

        const businessUnitParam = selectedBusinessUnit || null;
        Promise.all([getDashboardMetrics(businessUnitParam), getFlowPerformance(businessUnitParam)])
            .then(([dashboardData, flowData]) => {
                setMetrics(dashboardData);
                setFlowPerf(flowData);
            })
            .catch(err => setError(err.message))
            .finally(() => setIsLoading(false));
    }, [selectedBusinessUnit]);

    useEffect(() => {
        // Load business units on mount
        getBusinessUnits()
            .then(data => setBusinessUnits(data.businessUnits || []))
            .catch(() => setBusinessUnits([]));
    }, []);

    useEffect(() => {
        loadData();
        // Refresh every 5 minutes
        const interval = setInterval(loadData, 5 * 60 * 1000);
        return () => clearInterval(interval);
    }, [loadData]);

    if (isLoading) {
        return (
            <div className="dashboard loading">
                <div className="spinner" />
                <p>Loading dashboard metrics...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="dashboard error">
                <div className="error-banner">{error}</div>
                <button onClick={loadData}>Retry</button>
            </div>
        );
    }

    const { metrics: m } = metrics || {};

    const handleBusinessUnitChange = (e) => {
        setSelectedBusinessUnit(e.target.value);
    };

    return (
        <div className="dashboard">
            <div className="dashboard-header">
                <h2>Sync Health Dashboard</h2>
                <div className="dashboard-controls">
                    <div className="business-unit-selector">
                        <label htmlFor="businessUnit">Business Unit:</label>
                        <select
                            id="businessUnit"
                            value={selectedBusinessUnit}
                            onChange={handleBusinessUnitChange}
                            aria-label="Select Business Unit"
                        >
                            <option value="">All Business Units</option>
                            {businessUnits.map((bu) => (
                                <option key={bu.id || bu.name} value={bu.name || bu.id}>
                                    {bu.label || bu.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <button className="refresh-btn" onClick={loadData}>↻ Refresh</button>
                </div>
            </div>

            <div className="metrics-grid">
                <MetricCard
                    title="Last 24 Hours"
                    value={m?.last24Hours?.totalEvents || 0}
                    subtitle={`${m?.last24Hours?.errorEvents || 0} errors`}
                    isError={m?.last24Hours?.errorEvents > 0}
                />
                <MetricCard
                    title="Success Rate (24h)"
                    value={`${m?.last24Hours?.successRate || 100}%`}
                    isError={m?.last24Hours?.successRate < 95}
                />
                <MetricCard
                    title="Last 7 Days"
                    value={m?.last7Days?.totalEvents || 0}
                    subtitle={`${m?.last7Days?.errorEvents || 0} errors`}
                    isError={m?.last7Days?.errorEvents > 0}
                />
                <MetricCard
                    title="Success Rate (7d)"
                    value={`${m?.last7Days?.successRate || 100}%`}
                    isError={m?.last7Days?.successRate < 95}
                />
            </div>

            <div className="dashboard-grid">
                <div className="dashboard-section wide">
                    <h3>Flow Performance (7 days)</h3>
                    <FlowPerformanceTable flows={flowPerf?.flows} />
                </div>
            </div>
        </div>
    );
}

export default Dashboard;
