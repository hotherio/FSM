# Function Signature Model Tutorial

This folder contains a list of Jupyter notebook to introduce the Function Signature Model approach to LLM function calling.

First, create a `.env` file in this folder (`tutorial`) with your API key. The code uses Anthropic but is relatively agnostic to the provider.
```
ANTHROPIC_API_KEY="sk-..."
```

Then, to run jupyter-lab, use the following command:
```
uv run --with jupyter jupyter lab
```