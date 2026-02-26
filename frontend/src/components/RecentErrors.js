import React, { useState, useEffect } from 'react';
import { getRecentErrors } from '../services/api';

function RecentErrors({ onSelectError, compact = false }) {
    const [data, setData] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    const loadData = async () => {
        setIsLoading(true);
        setError(null);

        try {
            const result = await getRecentErrors();
            setData(result);
        } catch (err) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadData();
        // Auto-refresh every 2 minutes
        const interval = setInterval(loadData, 2 * 60 * 1000);
        return () => clearInterval(interval);
    }, []);

    const handleErrorClick = (err) => {
        if (onSelectError) {
            onSelectError(err.sfId || err.externalId || err.correlationId);
        }
    };

    if (isLoading && !data) {
        return (
            <div className={`recent-errors ${compact ? 'compact' : ''}`}>
                <div className="spinner small" />
            </div>
        );
    }

    if (error) {
        return (
            <div className={`recent-errors ${compact ? 'compact' : ''}`}>
                <div className="error-message small">{error}</div>
            </div>
        );
    }

    const errors = data?.errors || [];
    const displayErrors = compact ? errors.slice(0, 5) : errors;

    return (
        <div className={`recent-errors ${compact ? 'compact' : ''}`}>
            <div className="recent-errors-header">
                <h3>Recent Errors {data?.count > 0 && <span className="error-count">{data.count}</span>}</h3>
                <button className="refresh-btn small" onClick={loadData} title="Refresh">
                    ↻
                </button>
            </div>

            {displayErrors.length > 0 ? (
                <div className="errors-list">
                    {displayErrors.map((err, index) => (
                        <div
                            key={err.id || index}
                            className="error-item"
                            onClick={() => handleErrorClick(err)}
                            style={{ cursor: onSelectError ? 'pointer' : 'default' }}
                        >
                            <div className="error-item-header">
                                <span className="badge badge-error">{err.operation}</span>
                                <span className="error-time">
                                    {new Date(err.timestamp).toLocaleTimeString()}
                                </span>
                            </div>
                            {!compact && (
                                <>
                                    <div className="error-type">
                                        {err.sfType && <span className="badge badge-info">{err.sfType}</span>}
                                        {err.businessUnit && <span className="business-unit">{err.businessUnit}</span>}
                                    </div>
                                    <div className="error-flow">{err.flowName || 'Unknown Flow'}</div>
                                </>
                            )}
                            <div className="error-message-preview" title={err.message}>
                                {(err.message || 'No message').substring(0, compact ? 60 : 120)}
                                {(err.message?.length || 0) > (compact ? 60 : 120) ? '...' : ''}
                            </div>
                            {!compact && (
                                <div className="error-ids">
                                    {err.sfId && <span>SF: {err.sfId.substring(0, 15)}...</span>}
                                    {err.externalId && <span>Ext: {err.externalId}</span>}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            ) : (
                <div className="no-errors">
                    <span className="success-icon">✓</span>
                    <p>No recent errors!</p>
                </div>
            )}

            {compact && errors.length > 5 && (
                <div className="view-all-link">
                    + {errors.length - 5} more errors
                </div>
            )}
        </div>
    );
}

export default RecentErrors;
