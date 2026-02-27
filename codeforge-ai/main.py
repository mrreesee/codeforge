import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import re

app = FastAPI(title="CodeForge AI Linter Agent", version="1.0.0")

# Allow requests from the Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class CodeRequest(BaseModel):
    code: str
    language: str

class LinterIssue(BaseModel):
    line: int
    message: str
    severity: str

class AnalysisResponse(BaseModel):
    issues: list[LinterIssue]
    summary: str

@app.post("/api/analyze", response_model=AnalysisResponse)
async def analyze_code(request: CodeRequest):
    code = request.code
    issues = []
    lines = code.split('\n')

    # Simple Mock AI Linter logic based on RegEx rules for MVP Demonstration
    for i, line in enumerate(lines, 1):
        # Check for console.log
        if "console.log" in line:
            issues.append(LinterIssue(
                line=i,
                message="Avoid using console.log() in production code. Use a proper logging library.",
                severity="Warning"
            ))
        
        # Check for var keyword
        if re.search(r'\bvar\b', line):
            issues.append(LinterIssue(
                line=i,
                message="Use 'let' or 'const' instead of 'var' for block-scoped variables.",
                severity="Error"
            ))
            
        # Check for any usage
        if "any" in line and request.language in ["typescript", "ts"]:
            issues.append(LinterIssue(
                line=i,
                message="Avoid using 'any' type in TypeScript. Try to define explicit interfaces.",
                severity="Warning"
            ))

        # C# Check: Structured Logging
        if "Console.WriteLine" in line and request.language == "csharp":
            issues.append(LinterIssue(
                line=i,
                message="Consider structured logging (ILogger) over Console.WriteLine in production C#.",
                severity="Warning"
            ))

        # C++ Check: Legacy Printf
        if "printf" in line and request.language == "cpp":
             issues.append(LinterIssue(
                line=i,
                message="Consider using std::cout or modern formatting (std::format) instead of printf in modern C++.",
                severity="Warning"
            ))

        # Java Check: System.out
        if "System.out.print" in line and request.language == "java":
             issues.append(LinterIssue(
                line=i,
                message="Use a proper logging framework (like SLF4J, Logback) instead of System.out in Java.",
                severity="Warning"
            ))

    summary_msg = f"AI Linter Scan Complete. Found {len(issues)} issues."
    if len(issues) == 0:
         summary_msg = "Code looks great! No issues found."

    return AnalysisResponse(issues=issues, summary=summary_msg)

if __name__ == "__main__":
    # Start the FastAPI server on port 8001
    uvicorn.run(app, host="0.0.0.0", port=8001)
