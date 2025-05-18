// src/components/FunctionNode.tsx
import React, { memo } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { FaCheckCircle, FaTimesCircle, FaSpinner } from 'react-icons/fa';
import './FunctionNode.css'; // Styles for the node itself

// Define expected data structure for props, including status
type NodeStatus = 'pending' | 'running' | 'completed' | 'error';
type FunctionNodeData = {
    function_id: number | string;
    args: Record<string, any>;
    parents_ids?: (number | string)[];
    status?: NodeStatus; // Status from parent
};

// Helper to render argument values for the node body
const renderNodeArgValue = (value: any) => {
    if (typeof value === 'object' && value !== null && 'function_id' in value && 'json_path' in value) {
        return <span className="node-arg-ref">Ref(Func {value.function_id} → {value.json_path || 'output'})</span>;
    } else if (Array.isArray(value)) {
        // Display array content if short, otherwise placeholder
        const jsonString = JSON.stringify(value);
        return <span className="node-arg-complex">{jsonString.length > 50 ? '[...]' : jsonString}</span>;
    } else if (typeof value === 'object' && value !== null) {
        // Display object content if short, otherwise placeholder
        const jsonString = JSON.stringify(value);
        return <span className="node-arg-complex">{jsonString.length > 50 ? '{...}' : jsonString}</span>;
    } else {
        // Render primitive values directly, allow wrapping
        return <span className="node-arg-primitive">{String(value)}</span>;
    }
};


// Use NodeProps for better typing
const FunctionNode = ({ data }: NodeProps<FunctionNodeData>) => {
    const { function_id, args, status = 'pending' } = data;

    if (!args) {
        console.warn("FunctionNode received data without 'args':", data);
        return <div className="function-node error">Error: Missing args</div>;
    }

    const toolName = args.tool_name || 'Unknown Tool';
    const comment = args.comment;

    // Filter args for display in the node body
    const displayArgs = Object.entries(args).filter(
        ([key]) => key !== 'tool_name' && key !== 'comment'
    );

    // Determine the status icon
    const renderStatusIcon = () => {
        switch (status) {
            case 'running': return <FaSpinner key="running" className="status-icon running-icon" aria-label="Running" />;
            case 'completed': return <FaCheckCircle className="status-icon completed-icon" aria-label="Completed" />;
            case 'error': return <FaTimesCircle className="status-icon error-icon" aria-label="Error" />;
            case 'pending': default: return null;
        }
    };

    const nodeClasses = `function-node ${status}`;

    return (
        <div className={nodeClasses} data-status={status}>
            <Handle type="target" position={Position.Top} id={`target-${function_id}`} isConnectable={false} />

            <div className="node-header">
                <div className="node-title-group">
                    <span className="node-id">(ID: {function_id})</span>
                    <strong title={toolName}>{toolName}</strong>
                 </div>
                <div className="node-status-indicator"> {renderStatusIcon()} </div>
            </div>

            {/* Node Body displaying arguments and comment */}
            <div className="node-body">
                 <ul className="node-args-list">
                    {displayArgs.map(([key, value]) => (
                        <li key={key}>
                            <strong title={key}>{key}:</strong>
                            {renderNodeArgValue(value)}
                        </li>
                    ))}
                     {displayArgs.length === 0 && !comment && <li className="node-no-args"><em>(No arguments)</em></li>}
                </ul>
                 {comment && <div className="node-comment"><em>Comment:</em> {comment}</div>}
            </div>

            <Handle type="source" position={Position.Bottom} id={`source-${function_id}`} isConnectable={false} />
        </div>
    );
};

export default memo(FunctionNode);