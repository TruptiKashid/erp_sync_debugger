import React, { useState } from 'react';
import { getCorrelationTimeline } from '../services/api';

function TimelineEvent({ event, index }) {
    const [expanded, setExpanded] = useState(false);

    return (
        <div className={`timeline-event ${event.isError ? 'error' : 'success'}`}>
            <div className="timeline-marker">
                <div className="marker-dot" />
                {index > 0 && <div className="marker-line" />}
            </div>
            <div className="timeline-content">
                <div className="event-header">
                    <span className={`badge ${event.isError ? 'badge-error' : 'badge-success'}`}>
                        {event.operation}
                    </span>
                    <span className="event-time">{new Date(event.timestamp).toLocaleString()}</span>
                </div>
                <div className="event-flow">{event.flowName || 'Unknown Flow'}</div>
                {event.sfType && (
                    <div className="event-type">
                        <span className="badge badge-info">{event.sfType}</span>
                        {event.sfId && <span className="event-id">ID: {event.sfId}</span>}
                        {event.externalId && <span className="event-id">ExtID: {event.externalId}</span>}
                    </div>
                )}
                <div
                    className="event-message"
                    onClick={() => setExpanded(!expanded)}
                    style={{ cursor: event.message?.length > 100 ? 'pointer' : 'default' }}
                >
                    {expanded ? event.message : (event.message?.substring(0, 100) + (event.message?.length > 100 ? '...' : ''))}
                </div>
                {event.apiName && (
                    <div className="event-api">API: {event.apiName}</div>
                )}
            </div>
        </div>
    );
}

function Timeline({ onClose }) {
    const [correlationId, setCorrelationId] = useState('');
    const [timeline, setTimeline] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!correlationId.trim()) return;

        setIsLoading(true);
        setError(null);

        try {
            const data = await getCorrelationTimeline(correlationId.trim());
            setTimeline(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="timeline-container">
            <div className="timeline-header">
                <h2>Correlation Timeline</h2>
                {onClose && <button className="close-btn" onClick={onClose}>×</button>}
            </div>

            <form onSubmit={handleSearch} className="timeline-search">
                <input
                    type="text"
                    value={correlationId}
                    onChange={(e) => setCorrelationId(e.target.value)}
                    placeholder="Enter Correlation ID..."
                    disabled={isLoading}
                />
                <button type="submit" disabled={isLoading || !correlationId.trim()}>
                    {isLoading ? 'Loading...' : 'Trace'}
                </button>
            </form>

            {error && <div className="error-banner">{error}</div>}

            {timeline && (
                <div className="timeline-results">
                    <div className="timeline-summary">
                        <div className="summary-item">
                            <span className="summary-label">Correlation ID:</span>
                            <span className="summary-value">{timeline.correlationId}</span>
                        </div>
                        <div className="summary-item">
                            <span className="summary-label">Total Events:</span>
                            <span className="summary-value">{timeline.totalEvents}</span>
                        </div>
                        {timeline.startTime && (
                            <div className="summary-item">
                                <span className="summary-label">Start:</span>
                                <span className="summary-value">{new Date(timeline.startTime).toLocaleString()}</span>
                            </div>
                        )}
                        {timeline.endTime && (
                            <div className="summary-item">
                                <span className="summary-label">End:</span>
                                <span className="summary-value">{new Date(timeline.endTime).toLocaleString()}</span>
                            </div>
                        )}
                        <div className="summary-item">
                            <span className="summary-label">Status:</span>
                            <span className={`badge ${timeline.hasErrors ? 'badge-error' : 'badge-success'}`}>
                                {timeline.hasErrors ? 'Has Errors' : 'Success'}
                            </span>
                        </div>
                    </div>

                    {timeline.timeline?.length > 0 ? (
                        <div className="timeline-events">
                            {timeline.timeline.map((event, index) => (
                                <TimelineEvent key={event.id || index} event={event} index={index} />
                            ))}
                        </div>
                    ) : (
                        <div className="no-data">No events found for this correlation ID</div>
                    )}
                </div>
            )}

            {!timeline && !isLoading && !error && (
                <div className="timeline-help">
                    <p>Enter a correlation ID to trace the full journey of a sync process.</p>
                    <p>This will show all events in chronological order, helping you identify where issues occurred.</p>
                </div>
            )}
        </div>
    );
}

export default Timeline;
