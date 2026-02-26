import React, { useState } from 'react';
import { exportData } from '../services/api';

function ExportButton({ searchParams, disabled }) {
    const [isExporting, setIsExporting] = useState(false);
    const [showOptions, setShowOptions] = useState(false);

    const handleExport = async (format) => {
        setIsExporting(true);
        setShowOptions(false);

        try {
            const params = {
                ...searchParams,
                format
            };

            const data = await exportData(params);

            if (format === 'csv') {
                // Download CSV file
                const blob = new Blob([data], { type: 'text/csv' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `erp_sync_export_${new Date().toISOString().slice(0, 10)}.csv`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
            } else {
                // Download JSON file
                const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `erp_sync_export_${new Date().toISOString().slice(0, 10)}.json`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
            }
        } catch (error) {
            alert(`Export failed: ${error.message}`);
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <div className="export-button-container">
            <button
                className="export-btn"
                onClick={() => setShowOptions(!showOptions)}
                disabled={disabled || isExporting}
            >
                {isExporting ? 'Exporting...' : '⬇ Export'}
            </button>

            {showOptions && (
                <div className="export-options">
                    <button onClick={() => handleExport('json')}>
                        Export as JSON
                    </button>
                    <button onClick={() => handleExport('csv')}>
                        Export as CSV
                    </button>
                </div>
            )}
        </div>
    );
}

export default ExportButton;
