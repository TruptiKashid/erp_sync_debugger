import React, { useState, useEffect } from 'react';
import SearchForm from './components/SearchForm';
import Results from './components/Results';
import Dashboard from './components/Dashboard';
import Timeline from './components/Timeline';
import ErrorAggregation from './components/ErrorAggregation';
import RecentErrors from './components/RecentErrors';
import ExportButton from './components/ExportButton';
import { debugSyncEvents, checkHealth } from './services/api';

function App() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [results, setResults] = useState(null);
  const [apiStatus, setApiStatus] = useState('checking');
  const [activeTab, setActiveTab] = useState('search');
  const [searchParams, setSearchParams] = useState({});

  // Check API health on mount
  useEffect(() => {
    checkHealth()
      .then(() => setApiStatus('connected'))
      .catch(() => setApiStatus('disconnected'));
  }, []);

  const handleSearch = async (id, sfType, startDate, endDate, businessUnit) => {
    setIsLoading(true);
    setError(null);
    setResults(null);
    setSearchParams({ id, sfType, startDate, endDate, businessUnit });

    try {
      const data = await debugSyncEvents(id, sfType, startDate, endDate, businessUnit);
      setResults(data);
    } catch (err) {
      setError(err.message || 'An error occurred while searching');
    } finally {
      setIsLoading(false);
    }
  };

  const handleErrorSelect = (id) => {
    setActiveTab('search');
    handleSearch(id, null, null, null, null);
  };

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'search', label: 'Search', icon: '🔍' },
    { id: 'timeline', label: 'Timeline', icon: '📈' },
    { id: 'errors', label: 'Error Patterns', icon: '⚠️' },
  ];

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>ERP Sync Debugger</h1>
        <div className="header-status">
          {apiStatus === 'checking' && <span className="status checking">Connecting...</span>}
          {apiStatus === 'connected' && <span className="status connected">● Connected</span>}
          {apiStatus === 'disconnected' && <span className="status disconnected">● Disconnected</span>}
        </div>
      </header>

      <nav className="app-nav">
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <span className="tab-icon">{tab.icon}</span>
            <span className="tab-label">{tab.label}</span>
          </button>
        ))}
      </nav>

      <main className="app-main">
        {apiStatus === 'disconnected' && (
          <div className="error-banner">
            Unable to connect to the API. Make sure the MuleSoft application is running on port 8081.
          </div>
        )}

        {activeTab === 'dashboard' && <Dashboard />}

        {activeTab === 'search' && (
          <div className="search-view">
            <div className="search-main">
              <SearchForm onSearch={handleSearch} isLoading={isLoading} />

              {isLoading && (
                <div className="loading">
                  <div className="spinner"></div>
                  <p>Searching sync events...</p>
                </div>
              )}

              {error && <div className="error-banner">{error}</div>}

              {results && !isLoading && (
                <div className="results-container">
                  <div className="results-header">
                    <h3>Search Results</h3>
                    <ExportButton searchParams={searchParams} disabled={!results} />
                  </div>
                  <Results data={results} />
                </div>
              )}

              {results?.summary?.totalRecordsFound === 0 && (
                <div className="results">
                  <h3 className="section-title">No Records Found</h3>
                  <p style={{ color: 'rgba(255,255,255,0.7)' }}>
                    No records found matching the search criteria.
                  </p>
                  <ul style={{ marginTop: '15px', paddingLeft: '20px', color: 'rgba(255,255,255,0.6)' }}>
                    <li>Verify the ID is correct (salesforce_id, external_id, or correlation_id)</li>
                    <li>Check if the sf_type filter is too restrictive</li>
                    <li>The record may not have been synced yet</li>
                    <li>Try searching with just the ID without sf_type filter</li>
                  </ul>
                </div>
              )}
            </div>

            <aside className="search-sidebar">
              <RecentErrors onSelectError={handleErrorSelect} compact />
            </aside>
          </div>
        )}

        {activeTab === 'timeline' && <Timeline />}

        {activeTab === 'errors' && <ErrorAggregation onSearch={handleErrorSelect} />}
      </main>
    </div>
  );
}

export default App;
