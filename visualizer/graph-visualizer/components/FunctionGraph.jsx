import React, { useState, useEffect, useCallback, useMemo } from 'react';
import ReactFlow, {
    ReactFlowProvider,
    useNodesState,
    useEdgesState,
    addEdge,
    Controls,
    Background,
    MarkerType,
} from 'reactflow';
import dagre from 'dagre';

import FunctionNode from './FunctionNode'; // Import the custom node

import 'reactflow/dist/style.css'; // Default React Flow styles
import './FunctionGraph.css'; // Custom styles for graph container/justification

// Input data structure (same as before)
const functionsData = {
    // ... (paste your full functionsData object here) ...
    "functions": [
        {
            "function_id": 1,
            "args": { "comment": "Need to obtain a JWT token first to be able to upload the image later", "tool_name": "obtain_token" },
            "parents_ids": [],
        },
        {
            "function_id": 2,
            "args": {
                "image_description": "A panoramic view of Krakow...",
                "output_path": "krakow_panorama.jpg",
                "collage": [],
                "comment": "Generating a beautiful image...",
                "tool_name": "generate_image"
            },
            "parents_ids": [],
        },
        {
            "function_id": 3,
            "args": {
                "jwt_token": { "function_id": 1, "json_path": "content" },
                "path": { "function_id": 2, "json_path": "path" },
                "comment": "Uploading the generated Krakow image...",
                "tool_name": "upload_image"
            },
            "parents_ids": [1, 2],
        },
        {
            "function_id": 4,
            "args": {
                "image_id": { "function_id": 3, "json_path": "image_id" },
                "email": "favorite.customer@example.com",
                "comment": "Sharing the Krakow image...",
                "tool_name": "share_image"
            },
            "parents_ids": [3],
        }
    ],
    "task_done": true,
    "task_done_justification": "The task will be completed..."
};


// --- Dagre Layout Setup ---
const dagreGraph = new dagre.graphlib.Graph();
dagreGraph.setDefaultEdgeLabel(() => ({}));

const nodeWidth = 300; // Estimate or measure node width
const nodeHeight = 180; // Estimate or measure node height (adjust based on your content)

const getLayoutedElements = (nodes, edges, direction = 'TB') => {
    const isHorizontal = direction === 'LR';
    dagreGraph.setGraph({ rankdir: direction, nodesep: 50, ranksep: 70 }); // Adjust spacing

    nodes.forEach((node) => {
        // Give dagre the node dimensions
        dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
    });

    edges.forEach((edge) => {
        dagreGraph.setEdge(edge.source, edge.target);
    });

    dagre.layout(dagreGraph);

    nodes.forEach((node) => {
        const nodeWithPosition = dagreGraph.node(node.id);
        node.targetPosition = isHorizontal ? 'left' : 'top';
        node.sourcePosition = isHorizontal ? 'right' : 'bottom';

        // We are calculating positions - Dagre sets center point (x, y)
        node.position = {
            x: nodeWithPosition.x - nodeWidth / 2,
            y: nodeWithPosition.y - nodeHeight / 2,
        };

        return node;
    });

    return { nodes, edges };
};


// --- React Component ---

// Define custom node types (maps 'functionNode' string to the component)
const nodeTypes = { functionNode: FunctionNode };

function FunctionGraphFlow() {
    // React Flow state hooks
    const [nodes, setNodes, onNodesChange] = useNodesState([]);
    const [edges, setEdges, onEdgesChange] = useEdgesState([]);

    useEffect(() => {
        // Convert input data to React Flow nodes and edges
        const initialNodes = functionsData.functions.map((func) => ({
            id: func.function_id.toString(),
            type: 'functionNode', // Use our custom node type
            position: { x: 0, y: 0 }, // Initial position, layout will overwrite
            data: { ...func }, // Pass the whole function object as data
        }));

        const initialEdges = [];
        functionsData.functions.forEach((func) => {
            if (func.parents_ids && func.parents_ids.length > 0) {
                func.parents_ids.forEach((parentId) => {
                    initialEdges.push({
                        id: `e-${parentId}-${func.function_id}`,
                        source: parentId.toString(),
                        target: func.function_id.toString(),
                        markerEnd: { // Add arrowhead
                            type: MarkerType.ArrowClosed,
                            width: 20,
                            height: 20,
                            color: '#555',
                        },
                        style: { // Optional: style the edge line
                           strokeWidth: 1.5,
                           stroke: '#555',
                        }
                    });
                });
            }
             // Alternative: derive from FunctionOutputRef if parents_ids is missing
             // Object.values(func.args).forEach(arg => {
             //   if (typeof arg === 'object' && arg !== null && 'function_id' in arg) {
             //      initialEdges.push({ /* ... edge definition ... */});
             //   }
             // });
        });

        // Calculate layout
        const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(
            initialNodes,
            initialEdges
        );

        setNodes(layoutedNodes);
        setEdges(layoutedEdges);
    }, []); // Run only once on mount

    // Handle edge connections (optional, if you want users to connect nodes)
    const onConnect = useCallback(
        (params) => setEdges((eds) => addEdge(params, eds)),
        [setEdges]
    );

     // Memoize justification to avoid re-rendering if data doesn't change
     const justification = useMemo(() => (
        <div className="justification-box">
            <h3>Task Plan Status: {functionsData.task_done ? 'Done ✅' : 'Not Done ❌'}</h3>
            <p>{functionsData.task_done_justification || 'No justification provided.'}</p>
        </div>
     ), []); // Dependency array empty assuming functionsData is static here

    return (
        <div className="graph-page-container">
            <h1>Function Execution Graph (React Flow)</h1>
            <div className="reactflow-wrapper">
                 {/* Wrap with Provider for hooks */}
                <ReactFlowProvider>
                    <ReactFlow
                        nodes={nodes}
                        edges={edges}
                        onNodesChange={onNodesChange} // Allows node dragging, selection etc.
                        onEdgesChange={onEdgesChange} // Allows edge selection etc.
                        onConnect={onConnect}         // Handles new connections
                        nodeTypes={nodeTypes}         // Register custom node
                        fitView                       // Zooms/pans to fit graph initially
                        attributionPosition="top-right" // Or bottom-left etc.
                    >
                        <Controls />      {/* Zoom/Pan controls */}
                        <Background variant="dots" gap={12} size={1} /> {/* Background pattern */}
                        {/* <MiniMap />  Optional: Add a minimap */}
                    </ReactFlow>
                </ReactFlowProvider>
            </div>
            {justification}
        </div>
    );
}

export default FunctionGraphFlow; // Export the main component