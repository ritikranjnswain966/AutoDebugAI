import { GoogleGenAI, Type } from "@google/genai";
import readline from "readline";
import fs from "fs/promises";
import path from "path";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const apiKey = await new Promise((resolve) => {
  rl.question("Please enter your Gemini API key: ", (answer) => {
    rl.close();
    resolve(answer.trim());
  });
});

const ai = new GoogleGenAI({ apiKey });

// ============================================
// TOOL FUNCTIONS
// ============================================

async function listFiles({ directory }) {
  const files = [];
  const extensions = [
    ".js",
    ".jsx",
    ".ts",
    ".tsx",
    ".html",
    ".css",
    ".py",
    ".java",
    ".c",
    ".cpp",
    ".rb",
    ".php",
  ];

  async function scan(dir) {
    try {
      const items = await fs.readdir(dir); // Use async readdir

      for (const item of items) {
        const fullPath = path.join(dir, item);

        // Skip node_modules, dist, build
        if (
          fullPath.includes("node_modules") ||
          fullPath.includes("dist") ||
          fullPath.includes("build")
        )
          continue;

        const stat = await fs.stat(fullPath); // Use async stat

        if (stat.isDirectory()) {
          await scan(fullPath);
        } else if (stat.isFile()) {
          const ext = path.extname(item);
          if (extensions.includes(ext)) {
            files.push(fullPath);
          }
        }
      }
    } catch (error) {
      console.error(`Error scanning directory ${dir}:`, error.message);
      // Depending on requirements, might rethrow or return partial results
    }
  }

  await scan(directory);
  return { files };
}

async function readFile({ file_path }) {
  try {
    const content = await fs.readFile(file_path, "utf-8"); // Use async readFile
    return { content };
  } catch (error) {
    console.error(`Error reading file ${file_path}:`, error.message);
    return { error: error.message }; // Return error message instead of crashing
  }
}

async function writeFile({ file_path, content }) {
  try {
    await fs.writeFile(file_path, content, "utf-8"); // Use async writeFile
    return { success: true };
  } catch (error) {
    console.error(`Error writing file ${file_path}:`, error.message);
    return { error: error.message }; // Return error message instead of crashing
  }
}

// ============================================
// TOOL REGISTRY
// ============================================

const tools = {
  list_files: listFiles,
  read_file: readFile,
  write_file: writeFile,
};

// ============================================
// TOOL DECLARATIONS
// ============================================

const listFilesTool = {
  name: "list_files",
  description: "Get all supported code files in a directory",
  parameters: {
    type: Type.OBJECT,
    properties: {
      directory: {
        type: Type.STRING,
        description: "Directory path to scan",
      },
    },
    required: ["directory"],
  },
};

const readFileTool = {
  name: "read_file",
  description: "Read a file's content",
  parameters: {
    type: Type.OBJECT,
    properties: {
      file_path: {
        type: Type.STRING,
        description: "Path to the file",
      },
    },
    required: ["file_path"],
  },
};

const writeFileTool = {
  name: "write_file",
  description: "Write fixed content back to a file",
  parameters: {
    type: Type.OBJECT,
    properties: {
      file_path: {
        type: Type.STRING,
        description: "Path to the file to write",
      },
      content: {
        type: Type.STRING,
        description: "The fixed/corrected content",
      },
    },
    required: ["file_path", "content"],
  },
};

// ============================================
// MAIN FUNCTION
// ============================================

export async function runAgent(directoryPath) {
  // console.log(`🔍 Reviewing: ${directoryPath}\n`); // Removed console.log

  const History = [
    {
      role: "user",
      parts: [
        { text: `Review and fix all supported code in: ${directoryPath}` },
      ],
    },
  ];

  while (true) {
    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: History,
      config: {
        systemInstruction: `You are an expert Multi-Language code reviewer and fixer.

        **Your Job:**
        1. Use list_files to get all supported code files in the directory (JS, TS, Python, Java, C, C++, Ruby, PHP, etc.)
        2. Use read_file to read each file's content
        3. Analyze for issues specific to the language:

          **General & Web (HTML/CSS/JS):**
          - HTML: Semantic structure, accessibility, missing tags
          - CSS: Syntax, responsiveness, efficiency
          - JS/TS: Type safety, async/await patterns, memory leaks, security

          **Python (.py):**
          - Syntax/Indentation errors
          - PEP8 compliance
          - Type hinting opportunities
          - Logic bugs & efficient list/dict usage

          **Java (.java):**
          - Class structure & inheritance issues
          - Type safety & null pointer risks
          - Resource management (try-with-resources)

          **C/C++ (.c/.cpp):**
          - Memory leaks & pointer errors
          - Header/Include issues
          - Type safety & undefined behavior

          **Ruby (.rb) & PHP (.php):**
          - Syntax errors
          - Security vulnerabilities (SQLi, XSS)
          - Performance optimizations

        4. Use write_file to FIX the issues you found (write corrected code back)
        5. After fixing all files, respond with a summary report in TEXT format

        **Summary Report Format:**
        📊 CODE REVIEW COMPLETE

        Total Files Analyzed: X
        Files Fixed: Y

        🔴 SECURITY FIXES:
        - file:line - Details

        🟠 BUG FIXES:
        - file:line - Details

        🟡 CODE QUALITY IMPROVEMENTS:
        - file:line - Details

        Be practical and focus on real issues. Actually FIX the code, don't just report.`,
        tools: [
          {
            functionDeclarations: [listFilesTool, readFileTool, writeFileTool],
          },
        ],
      },
    });

    // Process ALL function calls at once
    if (result.functionCalls?.length > 0) {
      // Execute all function calls
      for (const functionCall of result.functionCalls) {
        const { name, args } = functionCall;

        // console.log(`📌 ${name}`); // Removed console.log
        const toolResponse = await tools[name](args);

        // Add function call to history
        History.push({
          role: "model",
          parts: [{ functionCall }],
        });

        // Add function response to history
        History.push({
          role: "user",
          parts: [
            {
              functionResponse: {
                name,
                response: { result: toolResponse },
              },
            },
          ],
        });
      }
    } else {
      console.log("\n" + result.text);
      break;
    }
  }
}

// node agent.js ../tester

const directory = process.argv[2] || ".";

await runAgent(directory);
