import React from 'react';

function SummaryCard({ data }) {
  return (
    <div className="summary-card">
      <div className="stat">
        <div className="stat-value">{data.totalRecordsFound}</div>
        <div className="stat-label">Total Records</div>
      </div>
      <div className={`stat ${data.errorRecordsFound > 0 ? 'error' : 'success'}`}>
        <div className="stat-value">{data.errorRecordsFound}</div>
        <div className="stat-label">Error Records</div>
      </div>
      <div className="stat">
        <div className="stat-value">
          {data.sfTypesFound ? data.sfTypesFound.length : 0}
        </div>
        <div className="stat-label">SF Types Found</div>
      </div>
    </div>
  );
}

function LatestRecord({ record }) {
  if (!record) return null;

  const formatPayload = (payload) => {
    if (!payload) return null;
    try {
      if (typeof payload === 'string') {
        return JSON.stringify(JSON.parse(payload), null, 2);
      }
      return JSON.stringify(payload, null, 2);
    } catch {
      return String(payload);
    }
  };

  const formattedPayload = formatPayload(record.payload);

  return (
    <div className="section">
      <h3 className="section-title">Latest Record</h3>
      <div className="record-card">
        <div className="record-field">
          <span className="field-label">SF Type:</span>
          <span className="field-value">
            <span className="badge badge-info">{record.sfType || 'N/A'}</span>
          </span>
        </div>
        <div className="record-field">
          <span className="field-label">SF ID:</span>
          <span className="field-value">{record.sfId || 'N/A'}</span>
        </div>
        <div className="record-field">
          <span className="field-label">External ID:</span>
          <span className="field-value">{record.externalId || 'N/A'}</span>
        </div>
        <div className="record-field">
          <span className="field-label">Operation:</span>
          <span
            className={`field-value ${(record.operation || '').includes('ERROR') ? 'error' : ''
              }`}
          >
            {record.operation || 'N/A'}
          </span>
        </div>
        <div className="record-field">
          <span className="field-label">Message:</span>
          <span className="field-value">{record.message || 'N/A'}</span>
        </div>
        <div className="record-field">
          <span className="field-label">Flow Name:</span>
          <span className="field-value">{record.flowName || 'N/A'}</span>
        </div>
        <div className="record-field">
          <span className="field-label">Timestamp:</span>
          <span className="field-value">{record.timestamp || 'N/A'}</span>
        </div>
        {formattedPayload && (
          <div className="record-field" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
            <span className="field-label" style={{ marginBottom: '8px' }}>Payload:</span>
            <pre style={{
              background: 'rgba(0,0,0,0.4)',
              padding: '12px',
              borderRadius: '6px',
              overflow: 'auto',
              maxHeight: '200px',
              fontSize: '12px',
              color: '#e4e6eb',
              margin: 0,
              width: '100%',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word'
            }}>
              {formattedPayload}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}


// Code analysis patterns to map errors to specific locations in the sync codebase
const CODE_ANALYSIS_PATTERNS = [
  // Data transformation errors
  {
    pattern: /cannot coerce|type mismatch|null.*pointer|undefined.*value/i,
    file: 'src/main/resources/dwl/',
    flow: 'Data Transformation',
    fix: 'Check DWL transformation file. Likely missing null-safe operator (?.) or default value handling.',
    dwlFiles: ['ERPSync.dwl', 'Utils.dwl', 'Stemco.dwl', 'Netsuite.dwl']
  },
  // Salesforce upsert errors
  {
    pattern: /upsert failed|duplicate.*value|external.*id.*not found|REQUIRED_FIELD_MISSING/i,
    file: 'src/main/mule/salesforce-sync.xml',
    flow: 'processChanges / processItems',
    fix: 'Check the upsert logic in salesforce-sync.xml. Verify External_Id__c mapping and required field population.',
    lineHint: 'Look for <salesforce:upsert> or http:request to salesforce-sys-api'
  },
  // NetSuite API errors  
  {
    pattern: /netsuite.*error|restlet.*fail|ns.*validation|invalid.*customer|order.*creation.*fail/i,
    file: 'src/main/mule/netsuite-impl.xml',
    flow: 'netsuiteOrdersInsertFlow',
    fix: 'Check NetSuite payload transformation. Verify schema validation (ns-create-order-*.json) and required fields.',
    lineHint: 'Look for <json:validate-schema> and http:request to netsuite-sys-api'
  },
  // Database/Cache errors
  {
    pattern: /postgres|sfcache|database|connection.*time|query.*fail/i,
    file: 'src/main/mule/data-fetch.xml',
    flow: 'subflowExtractSfCachedData / subflowExtractNetsuiteData',
    fix: 'Check database connection config in global.xml or verify sfcache-sys-api availability.',
    lineHint: 'Look for http:request config-ref="stemco-sfcache"'
  },
  // Scatter-gather / parallel fetch errors
  {
    pattern: /scatter.*gather|parallel.*fail|route.*error|composite.*error/i,
    file: 'src/main/mule/salesforce-sync.xml',
    flow: 'mainErpSyncFlow',
    fix: 'Check scatter-gather routes in salesforce-sync.xml. One of the parallel data fetches is failing.',
    lineHint: 'Lines 30-100: scatter-gather for SfCache, NetSuite, and Salesforce data extraction'
  },
  // Indexing errors
  {
    pattern: /indexing|webstore|trigger.*index/i,
    file: 'src/main/mule/implementation.xml',
    flow: 'sharedSubFlow',
    fix: 'Check indexing trigger logic. Concurrent indexing requests may conflict.',
    lineHint: 'Lines 119-140: triggerIndexing http request'
  },
  // Object store errors
  {
    pattern: /object.*store|os:retrieve|os:store|persistent.*store/i,
    file: 'src/main/mule/common-flows.xml',
    flow: 'cleanupSyncObjectStore',
    fix: 'Check ObjectStore configuration in global.xml. May need to clear stale keys.',
    lineHint: 'UpsertResultsObjectStore or Persistent_Object_store'
  },
  // Batch/foreach processing errors
  {
    pattern: /batch.*fail|foreach.*error|iteration.*fail|collection.*empty/i,
    file: 'src/main/mule/salesforce-sync.xml',
    flow: 'processChanges',
    fix: 'Check foreach loop processing. Verify collection is not empty and items have required fields.',
    lineHint: 'Lines 110-150: foreach over sfcacheskeys'
  },
  // HTTP/API errors
  {
    pattern: /http.*error|50[0-9]|40[0-9]|timeout|connection.*refused|until.*successful.*exhaust/i,
    file: 'src/main/mule/global.xml',
    flow: 'HTTP Configuration',
    fix: 'Check HTTP request configuration. Verify endpoint URL, authentication, and timeout settings.',
    lineHint: 'Check http:request-config elements and untilSuccessful retry settings'
  },
  // Customer/Account sync errors
  {
    pattern: /customer|account.*sync|crm.*owner|regional.*sales/i,
    file: 'src/main/mule/implementation.xml',
    flow: 'customLogicFlow',
    fix: 'Check customer filtering and CRM owner mapping in customLogicFlow.',
    lineHint: 'Lines 250-300: nscustomerEcomm filter and regionalSalesManager validation'
  },
  // Product/Catalog errors
  {
    pattern: /product|catalog|pricebook|inventory|sku/i,
    file: 'src/main/resources/dwl/CatalogBuilder.dwl',
    flow: 'Product Sync',
    fix: 'Check CatalogBuilder.dwl transformations. Verify product External_Id__c and pricing group mappings.',
    lineHint: 'Check itemGroup variable and ECOM_Pricing_Group__c mapping'
  },
  // Email/notification errors
  {
    pattern: /email.*fail|notification|template.*error/i,
    file: 'src/main/mule/implementation.xml',
    flow: 'sharedSubFlow',
    fix: 'Check email template configuration and utility-sys-api email endpoint.',
    lineHint: 'Look for http:request path="${stemco.utilitySysApi.path.email}"'
  }
];

const analyzeCodeLocation = (errorMessage, flowName) => {
  const message = (errorMessage || '').toLowerCase();
  const flow = (flowName || '').toLowerCase();

  const matches = [];

  for (const pattern of CODE_ANALYSIS_PATTERNS) {
    if (pattern.pattern.test(message) || pattern.pattern.test(flow)) {
      matches.push({
        file: pattern.file,
        flow: pattern.flow,
        fix: pattern.fix,
        lineHint: pattern.lineHint,
        dwlFiles: pattern.dwlFiles,
        confidence: 'high'
      });
    }
  }

  // If no specific match, provide general guidance based on flow name
  if (matches.length === 0 && flowName) {
    if (flow.includes('netsuite') || flow.includes('order')) {
      matches.push({
        file: 'src/main/mule/netsuite-impl.xml',
        flow: flowName,
        fix: 'Review the NetSuite integration flow for payload structure and validation.',
        confidence: 'medium'
      });
    } else if (flow.includes('salesforce') || flow.includes('sync')) {
      matches.push({
        file: 'src/main/mule/salesforce-sync.xml',
        flow: flowName,
        fix: 'Review the Salesforce sync flow for upsert logic and field mappings.',
        confidence: 'medium'
      });
    } else if (flow.includes('crm') || flow.includes('account')) {
      matches.push({
        file: 'src/main/mule/implementation.xml',
        flow: 'customLogicFlow',
        fix: 'Check custom logic for CRM/Account processing.',
        confidence: 'medium'
      });
    }
  }

  return matches;
};

const getFixSuggestionByErrorType = (errorType, errorMessage, flowName) => {
  const type = (errorType || '').toUpperCase();

  if (type.includes('SALESFORCE') || type.includes('SF_ERROR')) {
    return {
      action: 'Check with Salesforce team for the given error, or try directly through REST client using API with the payload.',
      severity: 'warning',
      team: 'Salesforce Team',
      codeAnalysis: null
    };
  }

  if (type.includes('REPORT_ERROR') || type === 'REPORT_ERROR') {
    const codeAnalysis = analyzeCodeLocation(errorMessage, flowName);
    return {
      action: codeAnalysis.length > 0
        ? 'Code analysis identified potential fix locations below.'
        : 'Review the error details and check the flow logic in implementation.xml.',
      severity: 'error',
      team: 'Development Team',
      codeAnalysis
    };
  }

  if (type.includes('REPORT_INTERRUPTED')) {
    return {
      action: 'Run/trigger the sync manually once again. This is usually a transient issue.',
      severity: 'info',
      team: 'Operations Team',
      codeAnalysis: null
    };
  }

  if (type.includes('NETSUITE') || type.includes('NS_ERROR')) {
    return {
      action: 'Check with NetSuite team regarding this error.',
      severity: 'warning',
      team: 'NetSuite Team',
      codeAnalysis: null
    };
  }

  return {
    action: 'Review the error details and check the relevant integration flow.',
    severity: 'info',
    team: 'Integration Team',
    codeAnalysis: analyzeCodeLocation(errorMessage, flowName)
  };
};

const getSeverityBadgeClass = (severity) => {
  switch (severity) {
    case 'error': return 'badge-error';
    case 'warning': return 'badge-warning';
    case 'info': return 'badge-info';
    default: return 'badge-info';
  }
};

function FixSuggestions({ analysis }) {
  if (!analysis?.fixSuggestions?.length) return null;

  return (
    <div className="section">
      <h3 className="section-title">Fix Suggestions</h3>
      <p style={{ marginBottom: '15px', color: 'rgba(255,255,255,0.7)' }}>
        Can be fixed:{' '}
        <span
          className={`badge ${analysis.canBeFixed?.includes('YES') ? 'badge-success' : 'badge-info'
            }`}
        >
          {analysis.canBeFixed}
        </span>
      </p>

      {analysis.fixSuggestions.map((suggestion, index) => {
        const errorType = suggestion.relatedErrors?.[0]?.operation || '';
        const errorMessage = suggestion.relatedErrors?.[0]?.message || '';
        const fixInfo = getFixSuggestionByErrorType(errorType, errorMessage);

        return (
          <div key={index} className="suggestion-card">
            <strong>SF Type: {suggestion.sfType}</strong>
            <div className="code-block">
              {`File: stemco-erpsync-prc-env/src/main/mule/${suggestion.location.file}
Flow: ${suggestion.location.flow}
${suggestion.location.description}`}
            </div>

            {suggestion.relatedErrors?.length > 0 && (
              <div className="error-list">
                <strong style={{ color: '#ff6b6b' }}>
                  Related Errors ({suggestion.relatedErrors.length}):
                </strong>
                {suggestion.relatedErrors.map((err, errIndex) => {
                  const errFixInfo = getFixSuggestionByErrorType(err.operation, err.message, err.flowName);
                  return (
                    <div key={errIndex} className="code-block error-item">
                      {`${err.message}
Operation: ${err.operation} | Flow: ${err.flowName}`}
                      <div style={{ marginTop: '10px', padding: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', borderLeft: '3px solid #4ecdc4' }}>
                        <div style={{ marginBottom: '5px' }}>
                          <span className={`badge ${getSeverityBadgeClass(errFixInfo.severity)}`}>
                            {errFixInfo.team}
                          </span>
                        </div>
                        <div style={{ color: '#4ecdc4', fontWeight: '500' }}>
                          Recommended Action:
                        </div>
                        <div style={{ color: 'rgba(255,255,255,0.9)', marginTop: '4px' }}>
                          {errFixInfo.action}
                        </div>

                        {/* Code Analysis Section */}
                        {errFixInfo.codeAnalysis && errFixInfo.codeAnalysis.length > 0 && (
                          <div style={{ marginTop: '12px', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '12px' }}>
                            <div style={{ color: '#ff9f43', fontWeight: '600', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span>📍</span> Code Location Analysis:
                            </div>
                            {errFixInfo.codeAnalysis.map((analysis, analysisIdx) => (
                              <div key={analysisIdx} style={{
                                background: 'rgba(0,0,0,0.3)',
                                padding: '10px',
                                borderRadius: '4px',
                                marginBottom: '8px',
                                borderLeft: analysis.confidence === 'high' ? '3px solid #51cf66' : '3px solid #ffc107'
                              }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                                  <span className={`badge ${analysis.confidence === 'high' ? 'badge-success' : 'badge-warning'}`}>
                                    {analysis.confidence === 'high' ? 'High Confidence' : 'Medium Confidence'}
                                  </span>
                                </div>
                                <div style={{ marginBottom: '4px' }}>
                                  <strong style={{ color: '#00d4ff' }}>File:</strong>{' '}
                                  <code style={{ background: 'rgba(0,212,255,0.1)', padding: '2px 6px', borderRadius: '3px', color: '#00d4ff' }}>
                                    stemco-erpsync-prc-env/{analysis.file}
                                  </code>
                                </div>
                                <div style={{ marginBottom: '4px' }}>
                                  <strong style={{ color: '#00d4ff' }}>Flow:</strong> {analysis.flow}
                                </div>
                                <div style={{ marginBottom: '4px' }}>
                                  <strong style={{ color: '#51cf66' }}>Fix:</strong> {analysis.fix}
                                </div>
                                {analysis.lineHint && (
                                  <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: '12px', fontStyle: 'italic' }}>
                                    💡 {analysis.lineHint}
                                  </div>
                                )}
                                {analysis.dwlFiles && analysis.dwlFiles.length > 0 && (
                                  <div style={{ marginTop: '6px' }}>
                                    <strong style={{ color: '#00d4ff', fontSize: '12px' }}>Check DWL files:</strong>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '4px' }}>
                                      {analysis.dwlFiles.map((dwl, dwlIdx) => (
                                        <span key={dwlIdx} style={{
                                          background: 'rgba(255,159,67,0.2)',
                                          color: '#ff9f43',
                                          padding: '2px 6px',
                                          borderRadius: '3px',
                                          fontSize: '11px'
                                        }}>
                                          {dwl}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function ErrorPatterns({ patterns }) {
  if (!patterns?.length) return null;

  return (
    <div className="section">
      <h3 className="section-title">Error Pattern Analysis</h3>
      {patterns.map((pattern, index) => (
        <div key={index} className="suggestion-card error">
          <strong>Pattern: {pattern.pattern}</strong>
          <div style={{ marginTop: '10px' }}>
            <div>
              <strong>Cause:</strong> {pattern.suggestion.cause}
            </div>
            <div style={{ marginTop: '8px' }}>
              <strong>Fix:</strong> {pattern.suggestion.fix}
            </div>
            <div style={{ marginTop: '8px' }}>
              <strong>Where:</strong> {pattern.suggestion.file}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function AllRecords({ records }) {
  if (!records?.length) return null;

  return (
    <div className="section">
      <h3 className="section-title">All Records ({records.length})</h3>
      <div className="records-list">
        {records.map((record, index) => (
          <div
            key={index}
            className={`record-card record-item ${(record.operation || '').includes('ERROR') ? 'error' : ''
              }`}
          >
            <div className="record-header">
              <span className="badge badge-info">{record.sfType || 'Unknown'}</span>
              <span className="record-timestamp">{record.timestamp}</span>
            </div>
            <div className="record-message">{record.message || 'No message'}</div>
            <div className="record-details">
              ID: {record.sfId || record.externalId || record.correlationId} | Op:{' '}
              {record.operation || 'N/A'}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProjectInfo({ projectInfo }) {
  if (!projectInfo) return null;

  return (
    <div className="section">
      <h3 className="section-title">Project Reference</h3>
      <div className="code-block">
        {`Project: ${projectInfo.project}
Base Path: ${projectInfo.basePath}

Key Files:
${projectInfo.keyFiles?.map((f) => `  - ${f}`).join('\n') || ''}

DWL Path: ${projectInfo.dwlPath}`}
      </div>
    </div>
  );
}

function Results({ data }) {
  if (!data) return null;

  return (
    <div className="results">
      <SummaryCard data={data.summary} />
      <LatestRecord record={data.latestRecord} />
      <FixSuggestions analysis={data.analysis} />
      <ErrorPatterns patterns={data.analysis?.matchedErrorPatterns} />
      <AllRecords records={data.allRecords} />
      <ProjectInfo projectInfo={data.projectInfo} />
    </div>
  );
}

export default Results;
