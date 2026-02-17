# AutoDebugAI

AutoDebugAI is an intelligent, multi-language code review and debugging agent powered by Google's Gemini API. It automatically scans your project directories, identifies bugs, security vulnerabilities, and code quality issues, and applies fixes directly to your files.

## Features

- **Multi-Language Support**: Debugs and fixes code in:
  - JavaScript (`.js`, `.jsx`, `.ts`, `.tsx`)
  - Python (`.py`)
  - Java (`.java`)
  - C / C++ (`.c`, `.cpp`)
  - Ruby (`.rb`)
  - PHP (`.php`)
  - Web (HTML, CSS)
- **Automated Fixes**: Doesn't just report issues—it rewrites the code to fix them.
- **Context-Aware**: Understands the context of your codebase to provide relevant solutions.

## Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher)
- A Google Gemini API Key

## Installation

1.  Clone the repository:

    ```bash
    git clone https://github.com/yourusername/AutoDebugAI.git
    cd AutoDebugAI
    ```

2.  Install dependencies:

    ```bash
    npm install
    ```

3.  **Configure API Key**:
    - Create a `.env` file in the root directory.
    - Add your API key:
      ```env
      API_KEY=your_gemini_api_key_here
      ```
    - **Important**: Ensure `src/index.js` is loading the key from `process.env`.

## Usage

To run the agent on a specific directory:

```bash
npm start <path-to-directory>
```

**Example:**

```bash
npm start ./my-project
```

If no directory is specified, it runs on the current directory:

```bash
npm start
```

## Supported Issues

The agent looks for:

- **Bugs**: Syntax errors, null pointer exceptions, logic errors.
- **Security**: Hardcoded secrets, injection vulnerabilities (SQLi, XSS), unsafe functions.
- **Code Quality**: Unused variables, poor naming conventions, inefficient logic, missing accessibility tags.

## License

This project is open-source and available under the [MIT License](LICENSE).

## Support

If you encounter any issues or have questions, please open an issue in the GitHub repository.

## Contribution

Contributions are welcome! Please feel free to submit a Pull Request.
