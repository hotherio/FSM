# Function Signature Model Visualizer

This folder contains a small application to illustrate the Function Signature Model approach to LLM function calling.
In particular, it shows the graph of dependencies between the function calls needed to solve a task and simulate the execution.

It does not contain any form of scheduler to properly resolve the dependencies and execute the actions - all the functions are mocked!

The project is composed of the following folders:
- `backend`: a FastAPI server responsible to provide the tool definitions to the frontend and handle the LLM requests
- `graph-visualizer`: a NextJS frontend that allows to configure the tools, send a request, displays the graph of dependencies and simulate an execution.


## How to run

First, create a `.env` file in the backend folder (`visualizer/backend`) with your API key. The code uses Anthropic but is relatively agnostic to the provider.
```
ANTHROPIC_API_KEY="sk-..."
```

Then, in a terminal, run the backend with:
```
cd backend
uv run main.py
```

Finally, in another terminal, run the frontend with:
```
cd graph-visualizer
npm run dev
```