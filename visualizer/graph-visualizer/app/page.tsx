// src/app/page.tsx
'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import ReactFlow, {
    ReactFlowProvider,
    useNodesState,
    useEdgesState,
    Controls,
    Background,
    MarkerType,
    useReactFlow,
    Node,
} from 'reactflow';
import dagre from 'dagre';
import { FaCheckCircle, FaTimesCircle, FaSpinner, FaInfoCircle, FaExclamationTriangle, FaCogs, FaPaperPlane, FaPlay, FaListAlt } from 'react-icons/fa'; // Added more icons

// Import the JSON Viewer and Theme
import JsonView from '@uiw/react-json-view';
import { vscodeTheme } from '@uiw/react-json-view/vscode'; // Using VS Code dark theme

// Import Custom Node FIRST
import FunctionNode from '@/components/FunctionNode';
import '@/components/FunctionNode.css';
import '@/app/globals.css';
import styles from './HomePage.module.css';

// --- Define nodeTypes at module scope ---
type NodeStatus = 'pending' | 'running' | 'completed' | 'error';
type FunctionNodeData = { function_id: number | string; args: Record<string, any>; parents_ids?: (number | string)[]; status?: NodeStatus; };
type ExecutionStatus = 'idle' | 'running' | 'completed' | 'error';
const nodeTypes = { functionNode: FunctionNode };
type LogLevel = 'info' | 'success' | 'error' | 'warning' | 'step';
type LogEntry = { id: number; timestamp: string; message: string; level: LogLevel; };

// --- Dagre Layout Setup ---
const nodeWidth = 320;
const nodeHeight = 240; // *** Increased node height slightly ***
const getLayoutedElements = (nodes: Node<FunctionNodeData>[], edges: any[], direction = 'TB') => { const g = new dagre.graphlib.Graph({ compound: false }); g.setDefaultEdgeLabel(() => ({})); const validNodes = Array.isArray(nodes) ? nodes : []; const validEdges = Array.isArray(edges) ? edges : []; if (validNodes.length === 0) return { nodes: [], edges: [] }; g.setGraph({ rankdir: direction, nodesep: 60, ranksep: 80, marginx: 20, marginy: 20 }); const addedNodeIds = new Set<string>(); validNodes.forEach((node) => { if (!node || typeof node.id === 'undefined' || node.id === null) { console.warn("Skip invalid node:", node); return; } const nodeIdStr = String(node.id); if (!addedNodeIds.has(nodeIdStr)) { try { g.setNode(nodeIdStr, { width: nodeWidth, height: nodeHeight }); addedNodeIds.add(nodeIdStr); } catch (nodeError) { console.error(`Error setting node '${nodeIdStr}':`, nodeError); } } else { console.warn(`Duplicate node ID skipped: '${nodeIdStr}'`); } }); let edgeCount = 0; validEdges.forEach((edge) => { if (!edge || typeof edge.source === 'undefined' || edge.source === null || typeof edge.target === 'undefined' || edge.target === null) { console.warn("Skip invalid edge:", edge); return; } const sourceIdStr = String(edge.source); const targetIdStr = String(edge.target); if (sourceIdStr === targetIdStr) { console.warn(`Skip self-loop on '${sourceIdStr}'`); return; } if (addedNodeIds.has(sourceIdStr) && addedNodeIds.has(targetIdStr)) { try { g.setEdge(sourceIdStr, targetIdStr); edgeCount++; } catch (edgeError) { console.error(`Error setting edge '${sourceIdStr}'->'${targetIdStr}':`, edgeError); } } else { console.warn(`Skip edge '${edge.id}': source '${sourceIdStr}' or target '${targetIdStr}' node not added.`); } }); try { dagre.layout(g); } catch (layoutError: any) { console.error("Dagre layout failed:", layoutError); if (layoutError.message.includes("Cycle")) console.error(">>> Cycle detected? Check 'parents_ids'."); validNodes.forEach((node, i) => node.position = { x: (i % 4) * 380, y: Math.floor(i / 4) * (nodeHeight + 80) }); return { nodes: validNodes, edges: validEdges }; } validNodes.forEach((node) => { const nodeIdStr = String(node.id); if (g.hasNode(nodeIdStr)) { const nodeWithPos = g.node(nodeIdStr); if (nodeWithPos && typeof nodeWithPos.x === 'number' && !isNaN(nodeWithPos.x) && typeof nodeWithPos.y === 'number' && !isNaN(nodeWithPos.y)) { node.targetPosition = 'top'; node.sourcePosition = 'bottom'; node.position = { x: nodeWithPos.x - nodeWidth / 2, y: nodeWithPos.y - nodeHeight / 2 }; } else { console.warn(`Node '${nodeIdStr}' invalid pos. Fallback.`); node.position = { x: 0, y: (parseInt(nodeIdStr, 10) || 0) * (nodeHeight + 50) }; } } else { console.error(`Node '${nodeIdStr}' not in layout results! Fallback.`); node.position = { x: 10, y: (parseInt(nodeIdStr, 10) || 0) * (nodeHeight + 50) }; } }); return { nodes: validNodes, edges: validEdges }; };


// --- Flow Component ---
function FlowComponent({ functionsData, nodeStatuses, onNodeClick }: { functionsData: any, nodeStatuses: Record<string | number, NodeStatus>, onNodeClick: (event: React.MouseEvent, node: Node<FunctionNodeData>) => void }) { const [nodes, setNodes, onNodesChange] = useNodesState<FunctionNodeData>([]); const [edges, setEdges, onEdgesChange] = useEdgesState([]); const { fitView } = useReactFlow(); useEffect(() => { if (!functionsData || !functionsData.functions?.length) { setNodes([]); setEdges([]); return; } const initialNodes: Node<FunctionNodeData>[] = functionsData.functions.map((f: any) => ({ id: String(f.function_id), type: 'functionNode', position: { x: 0, y: 0 }, data: { ...f, status: nodeStatuses[f.function_id] || 'pending', } })); const initialEdges: any[] = []; const nodeIds = new Set(initialNodes.map(n => n.id)); functionsData.functions.forEach((f: any) => { const targetId = String(f.function_id); if (f.parents_ids?.length) { f.parents_ids.forEach((pId: number | string) => { const sourceId = String(pId); if (nodeIds.has(sourceId) && nodeIds.has(targetId)) { initialEdges.push({ id: `e-${sourceId}-${targetId}`, source: sourceId, target: targetId, markerEnd: { type: MarkerType.ArrowClosed, width: 20, height: 20, color: '#555' }, style: { strokeWidth: 1.5, stroke: '#555' } }); } }); } }); if (initialNodes.length > 0) { const { nodes: ln, edges: le } = getLayoutedElements(initialNodes, initialEdges); setNodes(ln); setEdges(le); const timer = setTimeout(() => { if (fitView) { fitView({ padding: 0.15, duration: 300 }); } }, 100); return () => clearTimeout(timer); } else { setNodes([]); setEdges([]); } }, [functionsData, nodeStatuses, setNodes, setEdges, fitView]); return ( <ReactFlow nodes={nodes} edges={edges} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} nodeTypes={nodeTypes} nodesDraggable={true} nodesConnectable={false} elementsSelectable={true} panOnDrag={true} zoomOnScroll={true} zoomOnPinch={true} zoomOnDoubleClick={true} attributionPosition="bottom-left" className={styles.reactFlowCanvas} onNodeClick={onNodeClick} fitView > <Controls /> <Background variant="dots" gap={12} size={1} /> </ReactFlow> ); }


// --- Helper Component for Formatted Node Details ---
const FormattedNodeDetails = ({ data }: { data: any }) => { if (!data || !data.args) { return <div className={styles.detailSection}>Error: Invalid node data provided.</div>; } const { function_id, args, parents_ids } = data; const toolName = args.tool_name || 'Unknown Tool'; const comment = args.comment; const displayArgs = Object.entries(args).filter( ([key]) => key !== 'tool_name' && key !== 'comment' ); const renderArgValue = (value: any) => { if (typeof value === 'object' && value !== null && 'function_id' in value && 'json_path' in value) { return <span className={styles.refDetail}>Ref(Func {value.function_id} → {value.json_path || 'output'})</span>; } else if (Array.isArray(value)) { let valueStr = JSON.stringify(value, null, 2); return <pre className={styles.preFormattedValue}>{valueStr}</pre>; } else if (typeof value === 'object' && value !== null) { let valueStr = JSON.stringify(value, null, 2); return <pre className={styles.preFormattedValue}>{valueStr}</pre>; } else { let valueStr = String(value); if (valueStr.includes('\n')) { return <pre className={styles.preFormattedValue}>{valueStr}</pre>; } return <div>{valueStr}</div>; } }; return ( <div className={styles.formattedDetailsContainer}> <div className={styles.detailSection}> <h4 className={styles.detailHeader}>General</h4> <div className={styles.detailListItem}> <strong className={styles.detailLabel}>Tool:</strong> <div className={styles.detailValue}>{toolName}</div> </div> <div className={styles.detailListItem}> <strong className={styles.detailLabel}>Function ID:</strong> <div className={styles.detailValue}>{function_id}</div> </div> </div> {displayArgs.length > 0 && ( <div className={styles.detailSection}> <h4 className={styles.detailHeader}>Arguments</h4> <ul className={styles.detailList}> {displayArgs.map(([key, value]) => ( <li key={key} className={styles.detailListItem}> <strong className={styles.detailLabel} title={key}>{key}:</strong> <div className={styles.detailValue}>{renderArgValue(value)}</div> </li> ))} </ul> </div> )} {parents_ids && parents_ids.length > 0 && ( <div className={styles.detailSection}> <h4 className={styles.detailHeader}>Dependencies (Parent IDs)</h4> <div className={styles.detailListItem}> <strong className={styles.detailLabel}>Parents:</strong> <div className={styles.detailValue}>{parents_ids.join(', ')}</div> </div> </div> )} {comment && ( <div className={styles.detailSection}> <h4 className={styles.detailHeader}>Comment</h4> <div className={`${styles.detailListItem}`}> <strong className={styles.detailLabel}>Note:</strong> <div className={`${styles.detailValue} ${styles.detailComment}`}>{comment}</div> </div> </div> )} </div> ); };


// --- Main Page Component ---
export default function HomePage() {
    const [prompt, setPrompt] = useState("Generate an image of Krakow, upload it to our backend and then share it to our favorite customer");
    const [planJson, setPlanJson] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [justification, setJustification] = useState('');
    const [graphData, setGraphData] = useState<any>(null);
    const [isToolModalOpen, setIsToolModalOpen] = useState(false);
    const [allTools, setAllTools] = useState<any[]>([]);
    const [selectedTools, setSelectedTools] = useState<Set<string>>(new Set());
    const [isNodeDetailModalOpen, setIsNodeDetailModalOpen] = useState(false);
    const [selectedNodeData, setSelectedNodeData] = useState<any>(null);
    const [executionState, setExecutionState] = useState<ExecutionStatus>('idle');
    const [nodeStatuses, setNodeStatuses] = useState<Record<string | number, NodeStatus>>({});
    const executionPromises = useRef<Record<string | number, Promise<void>>>({});
    const [executionLogs, setExecutionLogs] = useState<LogEntry[]>([]);
    const logContainerRef = useRef<HTMLDivElement>(null);
    const logIdCounter = useRef<number>(0);

    useEffect(() => { if (logContainerRef.current) { logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight; } }, [executionLogs]);

    const addLog = useCallback((message: string, level: LogLevel = 'info') => {
        const timestamp = new Date().toLocaleTimeString();
        setExecutionLogs(prevLogs => [...prevLogs, { id: logIdCounter.current++, timestamp, message, level }]);
    }, []);

    useEffect(() => { const fetchTools = async () => { try { const response = await fetch('http://localhost:8001/tools'); if (!response.ok) throw new Error(`Tool fetch failed: ${response.statusText}`); const toolsData = await response.json(); setAllTools(toolsData); setSelectedTools(new Set(toolsData.map((t: any) => t.name))); } catch (err: any) { console.error("Fetch tools error:", err); setError("Could not load tools. Ensure the backend server is running."); setAllTools([]); setSelectedTools(new Set()); } }; fetchTools(); }, []);

    const handleToolToggle = useCallback((toolName: string, isSelected: boolean) => { setSelectedTools(prev => { const next = new Set(prev); if (isSelected) next.add(toolName); else next.delete(toolName); return next; }); }, []);

    const handleGeneratePlan = useCallback(async (event: React.FormEvent) => {
        event.preventDefault();
        if (selectedTools.size === 0) { setError("Please select at least one tool."); return; }
        console.log("Generating new plan...");
        setIsLoading(true);
        setError(null); setPlanJson(null); setGraphData(null); setJustification('');
        setExecutionState('idle'); setNodeStatuses({}); setExecutionLogs([]);
        executionPromises.current = {};
        try {
            const payload = { prompt: prompt, selected_tools: Array.from(selectedTools) };
            const response = await fetch('http://localhost:8001/generate_plan', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(payload) });
            if (!response.ok) { let errorDetail = response.statusText; try { const errData = await response.json(); errorDetail = errData.detail || JSON.stringify(errData); } catch (e) {} throw new Error(`API Error ${response.status}: ${errorDetail}`); }
            const data = await response.json();
            setPlanJson(data); setGraphData(data); setJustification(data.task_done_justification || '');
            if (data?.functions) { const initialStatuses: Record<string | number, NodeStatus> = {}; data.functions.forEach((f: any) => { initialStatuses[f.function_id] = 'pending'; }); setNodeStatuses(initialStatuses); console.log("Plan generated successfully."); } else { console.log("Plan generated, but no functions found."); }
        } catch (err: any) { console.error("Plan generation error:", err); setError(err.message); setPlanJson({ error: `Failed to generate plan: ${err.message}` }); setGraphData(null); setExecutionState('error'); } finally { setIsLoading(false); }
    }, [prompt, selectedTools]);

    const handleNodeClick = useCallback((event: React.MouseEvent, node: Node<FunctionNodeData>) => { setSelectedNodeData(node.data); setIsNodeDetailModalOpen(true); }, []);
    const closeNodeDetailModal = useCallback(() => { setIsNodeDetailModalOpen(false); setSelectedNodeData(null); }, []);

    // *** executeNode with Refined Logging ***
    const executeNode = useCallback(async (nodeId: string | number): Promise<void> => {
        if (executionPromises.current[nodeId]) { return executionPromises.current[nodeId]; }

        const nodePromise = (async () => {
            const nodeData = graphData?.functions?.find((f: any) => String(f.function_id) === String(nodeId));
            if (!nodeData) { const errorMsg = `Internal Error: Node data missing for ID ${nodeId}.`; console.error(errorMsg); addLog(errorMsg, 'error'); setNodeStatuses(prev => ({ ...prev, [nodeId]: 'error' })); throw new Error(errorMsg); }
            const toolName = nodeData.args?.tool_name || 'N/A';

            try {
                const parentIds = nodeData.parents_ids || [];
                if (parentIds.length > 0) {
                    // Log waiting only once before Promise.all
                    addLog(`Node ${nodeId} (${toolName}): Waiting for parent(s) ${parentIds.join(', ')}...`, 'step');
                    await Promise.all(parentIds.map(pId => executeNode(pId)));
                    // Log readiness *after* all parents are confirmed done
                    addLog(`Node ${nodeId} (${toolName}): All parents finished. Ready to start.`, 'info');
                }

                // Start Execution
                addLog(`Node ${nodeId} (${toolName}): Starting execution... 🚀`, 'step');
                setNodeStatuses(prev => ({ ...prev, [nodeId]: 'running' }));

                await new Promise(resolve => setTimeout(resolve, 3000)); // Simulate work

                // Complete Self
                addLog(`Node ${nodeId} (${toolName}): Execution finished successfully. ✅`, 'success');
                setNodeStatuses(prev => ({ ...prev, [nodeId]: 'completed' }));

            } catch (error: any) {
                 const failureReason = error?.message || 'Unknown error';
                 const errorMsg = `Node ${nodeId} (${toolName}): Execution failed! ❌ ${!failureReason.includes('Parent execution failed') ? `Reason: ${failureReason}` : '(Due to parent failure)'}`;
                 console.error(errorMsg, error);
                 if (!error?.loggedByChild) { addLog(errorMsg, 'error'); }
                 setNodeStatuses(prev => ({ ...prev, [nodeId]: 'error' }));
                 error.loggedByChild = true; // Mark error before re-throwing
                 throw error;
            }
        })();

        executionPromises.current[nodeId] = nodePromise;
        return nodePromise;

    }, [graphData, addLog]);


    // *** handleExecutePlan (remains the same logic - starts all, waits for all) ***
    const handleExecutePlan = useCallback(async () => {
        if (!graphData?.functions?.length || executionState === 'running') return;

        setExecutionLogs([{
             id: logIdCounter.current++, timestamp: new Date().toLocaleTimeString(),
             message: "🚀 Starting plan simulation...", level: 'info'
        }]);
        setExecutionState('running');
        const initialStatuses: Record<string | number, NodeStatus> = {};
        graphData.functions.forEach((f: any) => { initialStatuses[f.function_id] = 'pending'; });
        setNodeStatuses(initialStatuses);
        executionPromises.current = {}; // Clear previous promises map for the new run

        const allNodeIds = graphData.functions.map((f: any) => String(f.function_id));

        if (allNodeIds.length === 0) {
             addLog("🤔 No nodes in the plan to execute.", 'warning');
             setExecutionState('completed'); return;
        }

        addLog(`⏳ Initializing execution for ${allNodeIds.length} node(s)...`, 'info');
        const allNodePromises = allNodeIds.map(id => executeNode(id)); // Initiate all node executions

        try {
            await Promise.all(allNodePromises); // Wait for all promises to settle

            const finalStatuses = nodeStatuses; // Capture current state after waiting
             const hasErrors = Object.values(finalStatuses).some(status => status === 'error'); // Check final statuses

             if (hasErrors) {
                 addLog("Simulation completed with errors. ❌", 'error');
                 setExecutionState('error');
             } else {
                 addLog("🎉 Plan simulation completed successfully!", 'success');
                 setExecutionState('completed');
             }

        } catch (error: any) {
            // This catch block might be less likely to hit now if executeNode handles errors properly,
            // but keep it as a safety net.
            const errorMsg = `Simulation failed unexpectedly: ${error?.message || 'Unknown error'}`;
            console.error("Overall execution failed:", error);
            addLog(errorMsg, 'error');
            setExecutionState('error');
            // Mark remaining pending/running nodes as error state visually
             setNodeStatuses(prev => { const next = {...prev}; Object.keys(next).forEach(key => { if (next[key] === 'pending' || next[key] === 'running') { next[key] = 'error'; } }); return next; });
        }
    }, [graphData, executeNode, executionState, addLog, nodeStatuses]); // Added nodeStatuses


     // --- Render Log Entry ---
     const renderLogEntry = (log: LogEntry) => {
        let IconComponent;
        switch (log.level) {
            case 'success': IconComponent = FaCheckCircle; break;
            case 'error': IconComponent = FaTimesCircle; break;
            case 'warning': IconComponent = FaExclamationTriangle; break;
            case 'step': IconComponent = FaSpinner; break;
            case 'info': default: IconComponent = FaInfoCircle; break;
        }
        const formattedMessage = log.message
            .replace(/(Node\s+\d+)/g, '<strong>$1</strong>')
            .replace(/\(Tool:\s*([^)]+)\)/g, '(Tool: <strong>$1</strong>)');
        return (
            <p key={log.id} className={`${styles.logEntry} ${styles[`logLevel_${log.level}`]}`}>
                <span className={styles.logTimestamp}>[{log.timestamp}]</span>
                <IconComponent className={`${styles.logIcon} ${log.level === 'step' ? styles.spinnerIcon : ''}`} />
                <span dangerouslySetInnerHTML={{ __html: formattedMessage }} />
            </p>
        );
    };


     return (
        <main className={styles.pageContainer}>
            <div className={styles.leftPanel}>
                 <h2>Generate & Execute Plan ✨</h2>
                 <button onClick={() => setIsToolModalOpen(true)} className={styles.configureButton} disabled={isLoading || executionState === 'running' || allTools.length === 0} > <FaCogs /> Configure Tools ({selectedTools.size}/{allTools.length}) </button>

                 <form onSubmit={handleGeneratePlan} className={styles.promptForm}>
                    <label htmlFor="prompt-input">Your Request:</label>
                    <textarea id="prompt-input" value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={5} disabled={isLoading || executionState === 'running'} placeholder="Describe the task you want to achieve..." />
                    <div className={styles.buttonGroup}>
                        <button type="submit" className={`${styles.actionButton} ${styles.generateButton}`} disabled={isLoading || executionState === 'running' || selectedTools.size === 0}>
                           <FaPaperPlane /> {isLoading ? 'Generating...' : 'Generate Plan'}
                        </button>
                        {graphData?.functions?.length > 0 && (
                            <button type="button" onClick={handleExecutePlan} className={`${styles.actionButton} ${styles.executeButton}`} disabled={isLoading || executionState === 'running'} >
                                {executionState === 'running' ? (<><FaSpinner className={styles.spinnerIcon} /> Simulating...</>)
                                : executionState === 'completed' ? (<><FaCheckCircle/> Sim Complete</>)
                                : executionState === 'error' ? (<><FaTimesCircle/> Sim Failed</>)
                                : (<><FaPlay/> Execute Sim</>)}
                            </button>
                        )}
                    </div>
                 </form>

                 {isLoading && <div className={styles.loading}>Generating plan...</div>}
                 {error && <div className={styles.error}>Error: {error}</div>}

                 <details className={styles.detailsBlock} open>
                     <summary className={styles.detailsSummary}>📊 Execution Log</summary>
                     <div className={styles.executionLogPanel}>
                         <div ref={logContainerRef} className={styles.logList}>
                             {executionLogs.map(renderLogEntry)}
                             {executionLogs.length === 0 && <p className={styles.logPlaceholder}>Generate a plan and click 'Execute Simulation'...</p>}
                         </div>
                     </div>
                 </details>

                 {justification && !isLoading && (
                    <details className={styles.detailsBlock}>
                         <summary className={styles.detailsSummary}>🤔 Plan Justification</summary>
                         <div className={styles.justificationBox}> <p>{justification}</p> </div>
                     </details>
                  )}

                 <details className={styles.detailsBlock} open>
                     <summary className={styles.detailsSummary}>📄 Plan Details (API Response)</summary>
                     <div className={styles.jsonViewer}>
                         {planJson ? (
                             <JsonView value={planJson} style={vscodeTheme} displayDataTypes={false} enableClipboard displayObjectSize={false} name={false} collapsed={1} />
                         ) : (
                             <p style={{ padding: '10px 15px', color: '#666' }}> {isLoading ? 'Loading...' : 'Generate a plan to view details.'} </p>
                         )}
                     </div>
                 </details>
            </div>

            <div className={styles.rightPanel}> <ReactFlowProvider> <FlowComponent functionsData={graphData} nodeStatuses={nodeStatuses} onNodeClick={handleNodeClick} /> </ReactFlowProvider> </div>

            {isToolModalOpen && ( <div className={styles.modalBackdrop} onClick={() => setIsToolModalOpen(false)}> <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}> <h3><FaCogs/> Configure Available Tools</h3> <p>Select the tools the planner is allowed to use:</p> <div className={styles.toolList}> {allTools.length > 0 ? ( allTools.map((tool) => ( <div key={tool.name} className={styles.toolItem}> <input type="checkbox" id={`tool-${tool.name}`} checked={selectedTools.has(tool.name)} onChange={(e) => handleToolToggle(tool.name, e.target.checked)} /> <label htmlFor={`tool-${tool.name}`}> <strong>{tool.name}</strong><span className={styles.toolDescription}>{tool.description}</span> {tool.input_schema && ( <details className={styles.schemaDetails}> <summary>Input Schema</summary> <pre>{JSON.stringify(tool.input_schema, null, 2)}</pre> </details> )} {tool.output_schema && ( <details className={styles.schemaDetails}> <summary>Output Schema</summary> <pre>{JSON.stringify(tool.output_schema, null, 2)}</pre> </details> )} </label> </div> )) ) : ( <p>{error && !allTools.length ? "Error loading tools." : "Loading tools..."}</p> )} </div> <button onClick={() => setIsToolModalOpen(false)} className={styles.modalCloseButton}> Done </button> </div> </div> )}

            {isNodeDetailModalOpen && selectedNodeData && ( <div className={styles.nodeDetailModalBackdrop} onClick={closeNodeDetailModal}> <div className={styles.nodeDetailModalContent} onClick={(e) => e.stopPropagation()}> <h3 className={styles.nodeDetailModalHeader}> <FaListAlt/> Node Details (ID: {selectedNodeData.function_id}) </h3> <div className={styles.nodeDetailModalBody}> <FormattedNodeDetails data={selectedNodeData} /> <hr className={styles.detailSeparator} /> <h4 className={styles.detailHeader}>Raw JSON Data</h4> <div className={styles.rawJsonContainer}>
                                 {/* *** Apply theme/style to modal JSON *** */}
                                 <JsonView value={selectedNodeData} style={vscodeTheme} displayDataTypes={false} enableClipboard displayObjectSize={false} name={false} collapsed={false} />
                             </div> </div> <button onClick={closeNodeDetailModal} className={styles.nodeDetailCloseButton}> Close </button> </div> </div> )}
        </main>
    );
}