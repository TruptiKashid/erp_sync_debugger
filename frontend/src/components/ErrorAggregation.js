import React, { useState, useEffect } from 'react';
import { getErrorAggregation } from '../services/api';

function ErrorPatternCard({ pattern, onSearch }) {
    const [expanded, setExpanded] = useState(false);

    return (
        <div className="error-pattern-card">
            <div className="pattern-header">
                <div className="pattern-count">
                    <span className="count-value">{pattern.occurrenceCount}</span>
                    <span className="count-label">occurrences</span>
                </div>
                <div className="pattern-actions">
                    <button
                        className="expand-btn"
                        onClick={() => setExpanded(!expanded)}
                    >
                        {expanded ? '▲' : '▼'}
                    </button>
                </div>
            </div>

            <div
                className="pattern-message"
                onClick={() => setExpanded(!expanded)}
                style={{ cursor: 'pointer' }}
            >
                {expanded ? pattern.errorPattern : (pattern.errorPattern?.substring(0, 150) + '...')}
            </div>

            <div className="pattern-meta">
                <div className="meta-item">
                    <span className="meta-label">First seen:</span>
                    <span className="meta-value">{new Date(pattern.firstOccurrence).toLocaleDateString()}</span>
                </div>
                <div className="meta-item">
                    <span className="meta-label">Last seen:</span>
                    <span className="meta-value">{new Date(pattern.lastOccurrence).toLocaleString()}</span>
                </div>
            </div>

            {expanded && (
                <div className="pattern-details">
                    <div className="detail-section">
                        <h4>Affected SF Types:</h4>
                        <div className="tags">
                            {pattern.affectedTypes?.filter(Boolean).map((type, idx) => (
                                <span
                                    key={idx}
                                    className="tag badge badge-info"
                                    onClick={() => onSearch && onSearch(type)}
                                    style={{ cursor: onSearch ? 'pointer' : 'default' }}
                                >
                                    {type}
                                </span>
                            ))}
                        </div>
                    </div>
                    <div className="detail-section">
                        <h4>Affected Flows:</h4>
                        <div className="tags">
                            {pattern.affectedFlows?.filter(Boolean).map((flow, idx) => (
                                <span key={idx} className="tag badge badge-warning">{flow}</span>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function ErrorAggregation({ onSearch }) {
    const [data, setData] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [sortBy, setSortBy] = useState('count'); // 'count' | 'recent'

    const loadData = async () => {
        setIsLoading(true);
        setError(null);

        try {
            const result = await getErrorAggregation();
            setData(result);
        } catch (err) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const getSortedPatterns = () => {
        if (!data?.aggregatedErrors) return [];

        const patterns = [...data.aggregatedErrors];
        if (sortBy === 'recent') {
            return patterns.sort((a, b) => new Date(b.lastOccurrence) - new Date(a.lastOccurrence));
        }
        return patterns.sort((a, b) => b.occurrenceCount - a.occurrenceCount);
    };

    if (isLoading) {
        return (
            <div className="error-aggregation loading">
                <div className="spinner" />
                <p>Loading error patterns...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="error-aggregation error">
                <div className="error-banner">{error}</div>
                <button onClick={loadData}>Retry</button>
            </div>
        );
    }

    const patterns = getSortedPatterns();

    return (
        <div className="error-aggregation">
            <div className="aggregation-header">
                <h2>Error Pattern Analysis</h2>
                <div className="header-controls">
                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className="sort-select"
                    >
                        <option value="count">Sort by Frequency</option>
                        <option value="recent">Sort by Recent</option>
                    </select>
                    <button className="refresh-btn" onClick={loadData}>↻ Refresh</button>
                </div>
            </div>

            <div className="aggregation-summary">
                <p>
                    Found <strong>{data.totalPatterns}</strong> unique error patterns in the last 7 days.
                </p>
            </div>

            {patterns.length > 0 ? (
                <div className="patterns-list">
                    {patterns.map((pattern, index) => (
                        <ErrorPatternCard
                            key={index}
                            pattern={pattern}
                            onSearch={onSearch}
                        />
                    ))}
                </div>
            ) : (
                <div className="no-data success">
                    <span className="success-icon">✓</span>
                    <p>No recurring error patterns found in the last 7 days!</p>
                </div>
            )}
        </div>
    );
}

export default ErrorAggregation;
