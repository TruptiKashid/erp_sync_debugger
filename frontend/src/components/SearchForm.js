import React, { useState, useEffect } from 'react';
import { SF_TYPES, getBusinessUnits } from '../services/api';

function SearchForm({ onSearch, isLoading }) {
  const [searchId, setSearchId] = useState('');
  const [sfType, setSfType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [businessUnit, setBusinessUnit] = useState('');
  const [businessUnits, setBusinessUnits] = useState([]);
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    getBusinessUnits()
      .then(data => setBusinessUnits(data.businessUnits || []))
      .catch(() => setBusinessUnits([]));
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (searchId.trim()) {
      onSearch(searchId.trim(), sfType || null, startDate || null, endDate || null, businessUnit || null);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSubmit(e);
    }
  };

  const handleClearFilters = () => {
    setStartDate('');
    setEndDate('');
    setBusinessUnit('');
    setSfType('');
  };

  return (
    <div className="search-form">
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="searchId">
            ID (Salesforce ID, External ID, or Correlation ID)
          </label>
          <input
            type="text"
            id="searchId"
            value={searchId}
            onChange={(e) => setSearchId(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Enter ID to search..."
            disabled={isLoading}
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="sfType">Salesforce Type</label>
            <select
              id="sfType"
              value={sfType}
              onChange={(e) => setSfType(e.target.value)}
              disabled={isLoading}
            >
              {SF_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="businessUnit">Business Unit</label>
            <select
              id="businessUnit"
              value={businessUnit}
              onChange={(e) => setBusinessUnit(e.target.value)}
              disabled={isLoading}
            >
              <option value="">All Business Units</option>
              {businessUnits.map((bu) => (
                <option key={bu.name} value={bu.name}>
                  {bu.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          className="toggle-advanced"
          onClick={() => setShowAdvanced(!showAdvanced)}
        >
          {showAdvanced ? '▼ Hide Date Filters' : '▶ Show Date Filters'}
        </button>

        {showAdvanced && (
          <div className="form-row advanced-filters">
            <div className="form-group">
              <label htmlFor="startDate">Start Date</label>
              <input
                type="datetime-local"
                id="startDate"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <div className="form-group">
              <label htmlFor="endDate">End Date</label>
              <input
                type="datetime-local"
                id="endDate"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <button
              type="button"
              className="clear-filters-btn"
              onClick={handleClearFilters}
              disabled={isLoading}
            >
              Clear Filters
            </button>
          </div>
        )}

        <button type="submit" disabled={isLoading || !searchId.trim()}>
          {isLoading ? 'Searching...' : 'Search Sync Events'}
        </button>
      </form>
    </div>
  );
}

export default SearchForm;
