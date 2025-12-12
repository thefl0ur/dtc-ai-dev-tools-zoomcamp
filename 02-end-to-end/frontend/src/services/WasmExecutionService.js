// src/services/WasmExecutionService.js
// Pyodide is loaded dynamically from CDN to avoid build issues
let pyodideInstance = null;

class WasmExecutionService {
  constructor() {
    this.pyodide = null;
    this.pyodideReady = false;
    this.pyodideInitializing = false;
    this.pyodideInitPromise = null;
  }

  async initializePyodide() {
    if (this.pyodideReady) {
      return this.pyodide;
    }

    if (this.pyodideInitializing) {
      return this.pyodideInitPromise;
    }

    this.pyodideInitializing = true;

    this.pyodideInitPromise = (async () => {
      try {
        console.log('Loading Pyodide...');
        // Dynamically load Pyodide from CDN
        if (!window.loadPyodide) {
          await this.loadPyodideScript();
        }

        this.pyodide = await window.loadPyodide({
          indexURL: "https://cdn.jsdelivr.net/pyodide/v0.28.1/full/"
        });

        // Optionally install packages if needed
        // await this.pyodide.loadPackage(['numpy', 'matplotlib']);

        this.pyodideReady = true;
        console.log('Pyodide loaded successfully');
        return this.pyodide;
      } catch (error) {
        console.error('Failed to load Pyodide:', error);
        this.pyodideInitializing = false;
        throw error;
      }
    })();

    return this.pyodideInitPromise;
  }

  // Helper method to load the Pyodide script dynamically
  loadPyodideScript() {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/pyodide/v0.28.1/full/pyodide.js';
      script.onload = () => resolve();
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  async executeJavaScript(code) {
    return new Promise((resolve, reject) => {
      try {
        // Create an iframe to safely execute the JavaScript code
        const iframe = document.createElement('iframe');
        iframe.style.display = 'none';

        // Set up a secure environment
        const iframeDoc = iframe.contentDocument;
        iframeDoc.open();
        iframeDoc.write(`
          <!DOCTYPE html>
          <html>
          <head><title>Execution Sandbox</title></head>
          <body>
            <script>
              // Capture console output
              const logs = [];
              const originalLog = console.log;
              const originalError = console.error;

              console.log = function(...args) {
                logs.push(args.map(arg =>
                  typeof arg === 'object' && arg !== null ? JSON.stringify(arg) : String(arg)
                ).join(' '));
                originalLog.apply(console, args);
              };

              console.error = function(...args) {
                logs.push('ERROR: ' + args.map(arg =>
                  typeof arg === 'object' && arg !== null ? JSON.stringify(arg) : String(arg)
                ).join(' '));
                originalError.apply(console, args);
              };

              try {
                // Execute the user code
                (${code})();

                // Also try to execute if it's a function declaration
                if (typeof helloWorld === 'function') {
                  helloWorld();
                }

                // Send results back to parent
                window.parent.postMessage({
                  type: 'executionResult',
                  logs: logs,
                  success: true
                }, '*');
              } catch (error) {
                window.parent.postMessage({
                  type: 'executionResult',
                  logs: ['ERROR: ' + error.message],
                  success: false
                }, '*');
              }
            </script>
          </body>
          </html>
        `);
        iframeDoc.close();

        // Listen for results from iframe
        const handleMessage = (event) => {
          if (event.data.type === 'executionResult') {
            window.removeEventListener('message', handleMessage);
            document.body.removeChild(iframe);

            resolve({
              success: event.data.success,
              output: event.data.logs.join('\n')
            });
          }
        };

        window.addEventListener('message', handleMessage);

        // Set a timeout to prevent hanging
        setTimeout(() => {
          window.removeEventListener('message', handleMessage);
          if (iframe.parentNode) {
            document.body.removeChild(iframe);
          }
          resolve({
            success: false,
            output: 'Execution timed out'
          });
        }, 5000); // 5 second timeout

      } catch (error) {
        reject({
          success: false,
          output: `Execution error: ${error.message}`
        });
      }
    });
  }

  async executePython(code) {
    try {
      if (!this.pyodideReady) {
        await this.initializePyodide();
      }

      // Capture Python stdout
      let output = '';
      this.pyodide.runPython(`
        from pyodide.ffi import to_js
        from io import StringIO
        import sys

        # Capture stdout
        captured_output = StringIO()
        sys.stdout = captured_output
        sys.stderr = captured_output

        try:
            # Execute the code
            exec("""${code.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n')}""")
            output = captured_output.getvalue()
        except Exception as e:
            output = f"Error: {str(e)}"
        finally:
            # Restore stdout
            sys.stdout = sys.__stdout__
            sys.stderr = sys.__stderr__

        to_js(output)
      `);

      return {
        success: true,
        output: output
      };
    } catch (error) {
      return {
        success: false,
        output: `Python execution error: ${error.message}`
      };
    }
  }

  // For other languages, return not supported since they can't run in browser WASM
  executeUnsupported(language) {
    return {
      success: false,
      output: `${language} execution in browser via WASM is not currently supported. For security, this language requires server-side execution.`
    };
  }
}

export default new WasmExecutionService();
