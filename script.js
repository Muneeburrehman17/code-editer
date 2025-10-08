class AdvancedCodeEditor {
    constructor() {
        this.files = new Map();
        this.currentFile = 'untitled.js';
        this.editor = null;
        this.isFullscreen = false;
        
        this.initCodeMirror();
        this.initEventListeners();
        this.initFileSystem();
        this.updateStatusBar();
    }
    
    initCodeMirror() {
        this.editor = CodeMirror.fromTextArea(document.getElementById('codeEditor'), {
            lineNumbers: true,
            mode: 'javascript',
            theme: 'dracula',
            autoCloseBrackets: true,
            matchBrackets: true,
            styleActiveLine: true,
            indentUnit: 4,
            tabSize: 4,
            lineWrapping: true,
            foldGutter: true,
            gutters: ['CodeMirror-linenumbers', 'CodeMirror-foldgutter']
        });
        
        this.editor.on('change', () => {
            this.updateStatusBar();
            this.updateMinimap();
            this.saveCurrentFile();
        });
        
        this.editor.on('cursorActivity', () => {
            this.updateStatusBar();
        });
    }
    
    initEventListeners() {
        // File operations
        document.getElementById('newBtn').addEventListener('click', () => this.newFile());
        document.getElementById('openBtn').addEventListener('click', () => this.openFile());
        document.getElementById('saveBtn').addEventListener('click', () => this.saveFile());
        document.getElementById('runBtn').addEventListener('click', () => this.runCode());
        document.getElementById('formatBtn').addEventListener('click', () => this.formatCode());
        document.getElementById('fullscreenBtn').addEventListener('click', () => this.toggleFullscreen());
        
        // Language and theme changes
        document.getElementById('language').addEventListener('change', (e) => {
            this.changeLanguage(e.target.value);
        });
        
        document.getElementById('theme').addEventListener('change', (e) => {
            this.changeTheme(e.target.value);
        });
        
        // Output tabs
        document.querySelectorAll('.output-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                this.switchOutputTab(e.target.dataset.tab);
            });
        });
        
        // File input
        document.getElementById('fileInput').addEventListener('change', (e) => {
            this.handleFileUpload(e.target.files[0]);
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                switch(e.key) {
                    case 's':
                        e.preventDefault();
                        this.saveFile();
                        break;
                    case 'o':
                        e.preventDefault();
                        this.openFile();
                        break;
                    case 'n':
                        e.preventDefault();
                        this.newFile();
                        break;
                    case 'Enter':
                        e.preventDefault();
                        this.runCode();
                        break;
                }
            }
        });
    }
    
    initFileSystem() {
        this.files.set('untitled.js', {
            content: '// Welcome to CodeEditor Pro\n// Press Ctrl+Enter to run JavaScript\n\nconsole.log("Hello, World!");\n\n// Try some examples:\nconst greeting = "Welcome to Advanced Code Editor!";\nconsole.log(greeting);\n\n// Math operations\nconst result = Math.PI * 2;\nconsole.log("2π =", result);',
            language: 'javascript',
            modified: false
        });
        
        this.loadFile('untitled.js');
        this.updateFileExplorer();
    }
    
    newFile() {
        const fileName = prompt('Enter file name:', 'untitled.js');
        if (fileName && !this.files.has(fileName)) {
            this.files.set(fileName, {
                content: '',
                language: this.getLanguageFromExtension(fileName),
                modified: false
            });
            this.loadFile(fileName);
            this.updateFileExplorer();
            this.addTab(fileName);
        }
    }
    
    openFile() {
        document.getElementById('fileInput').click();
    }
    
    handleFileUpload(file) {
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                this.files.set(file.name, {
                    content: e.target.result,
                    language: this.getLanguageFromExtension(file.name),
                    modified: false
                });
                this.loadFile(file.name);
                this.updateFileExplorer();
                this.addTab(file.name);
            };
            reader.readAsText(file);
        }
    }
    
    saveFile() {
        const content = this.editor.getValue();
        const fileName = this.currentFile;
        const extension = this.getFileExtension(this.files.get(fileName).language);
        
        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
        
        this.showOutput('File saved successfully!', 'success');
    }
    
    loadFile(fileName) {
        this.saveCurrentFile();
        this.currentFile = fileName;
        const file = this.files.get(fileName);
        
        this.editor.setValue(file.content);
        this.changeLanguage(file.language);
        this.updateActiveTab();
    }
    
    saveCurrentFile() {
        if (this.currentFile && this.files.has(this.currentFile)) {
            this.files.get(this.currentFile).content = this.editor.getValue();
        }
    }
    
    runCode() {
        const code = this.editor.getValue();
        const language = this.files.get(this.currentFile).language;
        
        this.switchOutputTab('console');
        
        if (!code.trim()) {
            this.showOutput('No code to run!', 'error');
            return;
        }
        
        switch (language) {
            case 'javascript':
                this.runJavaScript(code);
                break;
            case 'html':
                this.runHTML(code);
                break;
            case 'css':
                this.previewCSS(code);
                break;
            default:
                this.showOutput(`Running ${language} code is not supported in browser.`, 'warning');
        }
    }
    
    runJavaScript(code) {
        try {
            const consoleOutput = [];
            const originalLog = console.log;
            const originalError = console.error;
            const originalWarn = console.warn;
            
            console.log = (...args) => {
                consoleOutput.push({ type: 'log', content: args.join(' ') });
            };
            console.error = (...args) => {
                consoleOutput.push({ type: 'error', content: args.join(' ') });
            };
            console.warn = (...args) => {
                consoleOutput.push({ type: 'warning', content: args.join(' ') });
            };
            
            const result = eval(code);
            
            console.log = originalLog;
            console.error = originalError;
            console.warn = originalWarn;
            
            let output = '';
            consoleOutput.forEach(item => {
                output += `<div class="${item.type}">${item.content}</div>`;
            });
            
            if (result !== undefined && consoleOutput.length === 0) {
                output = `<div class="success">${result}</div>`;
            }
            
            document.getElementById('console').innerHTML = output || '<div class="success">Code executed successfully!</div>';
            
        } catch (error) {
            this.showOutput(`Error: ${error.message}`, 'error');
        }
    }
    
    runHTML(code) {
        this.switchOutputTab('preview');
        const preview = document.getElementById('preview');
        preview.innerHTML = `<iframe srcdoc="${code.replace(/"/g, '&quot;')}"></iframe>`;
    }
    
    previewCSS(code) {
        this.switchOutputTab('preview');
        const preview = document.getElementById('preview');
        const html = `
            <!DOCTYPE html>
            <html>
            <head>
                <style>${code}</style>
            </head>
            <body>
                <h1>CSS Preview</h1>
                <p>This is a sample paragraph.</p>
                <div class="box">Sample div element</div>
                <button>Sample button</button>
            </body>
            </html>
        `;
        preview.innerHTML = `<iframe srcdoc="${html.replace(/"/g, '&quot;')}"></iframe>`;
    }
    
    formatCode() {
        const code = this.editor.getValue();
        const language = this.files.get(this.currentFile).language;
        
        if (language === 'javascript') {
            try {
                // Simple formatting for JavaScript
                const formatted = code
                    .replace(/;/g, ';\n')
                    .replace(/{/g, '{\n')
                    .replace(/}/g, '\n}\n')
                    .split('\n')
                    .map(line => line.trim())
                    .filter(line => line.length > 0)
                    .join('\n');
                
                this.editor.setValue(formatted);
                this.showOutput('Code formatted successfully!', 'success');
            } catch (error) {
                this.showOutput('Error formatting code', 'error');
            }
        } else {
            this.showOutput('Formatting not available for this language', 'warning');
        }
    }
    
    changeLanguage(language) {
        const modes = {
            'javascript': 'javascript',
            'python': 'python',
            'html': 'xml',
            'css': 'css',
            'json': 'javascript',
            'xml': 'xml'
        };
        
        this.editor.setOption('mode', modes[language] || 'javascript');
        if (this.currentFile) {
            this.files.get(this.currentFile).language = language;
        }
    }
    
    changeTheme(theme) {
        this.editor.setOption('theme', theme);
    }
    
    toggleFullscreen() {
        const container = document.querySelector('.container');
        if (!this.isFullscreen) {
            container.requestFullscreen();
            document.getElementById('fullscreenBtn').innerHTML = '<i class="fas fa-compress"></i>';
        } else {
            document.exitFullscreen();
            document.getElementById('fullscreenBtn').innerHTML = '<i class="fas fa-expand"></i>';
        }
        this.isFullscreen = !this.isFullscreen;
    }
    
    switchOutputTab(tabName) {
        document.querySelectorAll('.output-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelectorAll('.output-panel').forEach(panel => {
            panel.classList.remove('active');
        });
        
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
        document.getElementById(tabName).classList.add('active');
    }
    
    updateStatusBar() {
        const cursor = this.editor.getCursor();
        const content = this.editor.getValue();
        
        document.getElementById('cursorPos').textContent = `Ln ${cursor.line + 1}, Col ${cursor.ch + 1}`;
        document.getElementById('fileSize').textContent = `${content.length} chars`;
    }
    
    updateMinimap() {
        const content = this.editor.getValue();
        const lines = content.split('\n').slice(0, 20);
        document.getElementById('minimapContent').textContent = lines.join('\n');
    }
    
    updateFileExplorer() {
        const fileList = document.getElementById('fileList');
        fileList.innerHTML = '';
        
        this.files.forEach((file, fileName) => {
            const fileItem = document.createElement('div');
            fileItem.className = 'file-item';
            fileItem.innerHTML = `<i class="fas fa-file-code"></i>${fileName}`;
            fileItem.addEventListener('click', () => this.loadFile(fileName));
            fileList.appendChild(fileItem);
        });
    }
    
    addTab(fileName) {
        const tabsContainer = document.querySelector('.tabs');
        const existingTab = document.querySelector(`[data-file="${fileName}"]`);
        
        if (!existingTab) {
            const tab = document.createElement('div');
            tab.className = 'tab';
            tab.dataset.file = fileName;
            tab.innerHTML = `
                <span>${fileName}</span>
                <i class="fas fa-times close-tab"></i>
            `;
            
            tab.addEventListener('click', (e) => {
                if (e.target.classList.contains('close-tab')) {
                    this.closeTab(fileName);
                } else {
                    this.loadFile(fileName);
                }
            });
            
            tabsContainer.appendChild(tab);
        }
        
        this.updateActiveTab();
    }
    
    updateActiveTab() {
        document.querySelectorAll('.tab').forEach(tab => {
            tab.classList.remove('active');
        });
        
        const activeTab = document.querySelector(`[data-file="${this.currentFile}"]`);
        if (activeTab) {
            activeTab.classList.add('active');
        }
    }
    
    closeTab(fileName) {
        if (this.files.size > 1) {
            this.files.delete(fileName);
            document.querySelector(`[data-file="${fileName}"]`).remove();
            
            if (this.currentFile === fileName) {
                const firstFile = this.files.keys().next().value;
                this.loadFile(firstFile);
            }
            
            this.updateFileExplorer();
        }
    }
    
    showOutput(message, type = 'success') {
        document.getElementById('console').innerHTML = `<div class="${type}">${message}</div>`;
    }
    
    getLanguageFromExtension(fileName) {
        const ext = fileName.split('.').pop().toLowerCase();
        const langMap = {
            'js': 'javascript',
            'py': 'python',
            'html': 'html',
            'css': 'css',
            'json': 'json',
            'xml': 'xml'
        };
        return langMap[ext] || 'javascript';
    }
    
    getFileExtension(language) {
        const extensions = {
            'javascript': 'js',
            'python': 'py',
            'html': 'html',
            'css': 'css',
            'json': 'json',
            'xml': 'xml'
        };
        return extensions[language] || 'txt';
    }
}

// Initialize the advanced code editor
document.addEventListener('DOMContentLoaded', () => {
    new AdvancedCodeEditor();
});