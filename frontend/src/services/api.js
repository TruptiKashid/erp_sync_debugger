// API service for ERP Sync Debugger

const API_BASE_URL = process.env.REACT_APP_API_URL || '/api';

// Allowed business units - only data for these units will be displayed
export const ALLOWED_BUSINESS_UNITS = ['stemco', 'garlock-eu'];

/**
 * Debug sync events by searching with ID and optional SF type
 * @param {string} id - Salesforce ID, External ID, or Correlation ID
 * @param {string|null} sfType - Optional Salesforce type filter
 * @param {string|null} startDate - Optional start date filter
 * @param {string|null} endDate - Optional end date filter
 * @param {string|null} businessUnit - Optional business unit filter
 * @returns {Promise<Object>} - Debug results with analysis
 */
export async function debugSyncEvents(id, sfType = null, startDate = null, endDate = null, businessUnit = null) {
  const response = await fetch(`${API_BASE_URL}/debug`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      id: id,
      sf_type: sfType || null,
      start_date: startDate || null,
      end_date: endDate || null,
      business_unit: businessUnit || null,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
  }

  return response.json();
}

/**
 * Check API health status
 * @returns {Promise<Object>} - Health check response
 */
export async function checkHealth() {
  const response = await fetch(`${API_BASE_URL}/health`);

  if (!response.ok) {
    throw new Error(`Health check failed: ${response.status}`);
  }

  return response.json();
}

/**
 * Get dashboard metrics
 * @param {string|null} businessUnit - Optional business unit filter
 * @returns {Promise<Object>} - Dashboard metrics
 */
export async function getDashboardMetrics(businessUnit = null) {
  const params = new URLSearchParams();
  if (businessUnit) params.append('business_unit', businessUnit);

  const url = `${API_BASE_URL}/dashboard${params.toString() ? '?' + params.toString() : ''}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Failed to fetch dashboard metrics: ${response.status}`);
  }

  return response.json();
}

/**
 * Get recent errors
 * @returns {Promise<Object>} - Recent errors list
 */
export async function getRecentErrors() {
  const response = await fetch(`${API_BASE_URL}/recent-errors`);

  if (!response.ok) {
    throw new Error(`Failed to fetch recent errors: ${response.status}`);
  }

  return response.json();
}

/**
 * Get correlation timeline
 * @param {string} correlationId - Correlation ID to trace
 * @returns {Promise<Object>} - Timeline of events
 */
export async function getCorrelationTimeline(correlationId) {
  const response = await fetch(`${API_BASE_URL}/timeline`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ correlationId }),
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch timeline: ${response.status}`);
  }

  return response.json();
}

/**
 * Get aggregated errors
 * @returns {Promise<Object>} - Aggregated error patterns
 */
export async function getErrorAggregation() {
  const response = await fetch(`${API_BASE_URL}/error-aggregation`);

  if (!response.ok) {
    throw new Error(`Failed to fetch error aggregation: ${response.status}`);
  }

  return response.json();
}

/**
 * Get available business units (returns only allowed units)
 * @returns {Promise<Object>} - List of business units
 */
export async function getBusinessUnits() {
  // Return only the allowed business units
  const businessUnits = ALLOWED_BUSINESS_UNITS.map((name) => ({ name }));
  return { businessUnits };
}

/**
 * Get flow performance metrics
 * @param {string|null} businessUnit - Optional business unit filter
 * @returns {Promise<Object>} - Flow performance data
 */
export async function getFlowPerformance(businessUnit = null) {
  const params = new URLSearchParams();
  if (businessUnit) params.append('business_unit', businessUnit);

  const url = `${API_BASE_URL}/flow-performance${params.toString() ? '?' + params.toString() : ''}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Failed to fetch flow performance: ${response.status}`);
  }

  return response.json();
}

/**
 * Export data
 * @param {Object} params - Export parameters
 * @returns {Promise<Object|string>} - Exported data
 */
export async function exportData(params) {
  const response = await fetch(`${API_BASE_URL}/export`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  });

  if (!response.ok) {
    throw new Error(`Failed to export data: ${response.status}`);
  }

  if (params.format === 'csv') {
    return response.text();
  }
  return response.json();
}

// SF Types available for filtering
export const SF_TYPES = [
  { value: '', label: 'All Types' },
  { value: 'Product2', label: 'Product2' },
  { value: 'PricebookEntry', label: 'PricebookEntry' },
  { value: 'PricebookEntryAdjustment', label: 'PricebookEntryAdjustment' },
  { value: 'PriceAdjustmentSchedule', label: 'PriceAdjustmentSchedule' },
  { value: 'PriceAdjustmentTier', label: 'PriceAdjustmentTier' },
  { value: 'CommerceEntitlementProduct', label: 'CommerceEntitlementProduct' },
  { value: 'Account', label: 'Account' },
  { value: 'Contact', label: 'Contact' },
  { value: 'Order', label: 'Order' },
  { value: 'NetsuiteOrder', label: 'NetsuiteOrder' },
  { value: 'BuyerGroup', label: 'BuyerGroup' },
  { value: 'BuyerGroupMember', label: 'BuyerGroupMember' },
  { value: 'CommerceEntitlementPolicy', label: 'CommerceEntitlementPolicy' },
  { value: 'ProductMedia', label: 'ProductMedia' },
  { value: 'ProductCatalog', label: 'ProductCatalog' },
  { value: 'ProductCategory', label: 'ProductCategory' },
  { value: 'ProductCategoryProduct', label: 'ProductCategoryProduct' },
];
