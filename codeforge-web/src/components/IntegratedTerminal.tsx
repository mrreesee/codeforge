"use client";

import React, { useEffect, useRef } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { invoke } from '@tauri-apps/api/core';
import '@xterm/xterm/css/xterm.css';

export const IntegratedTerminal: React.FC = () => {
    const terminalRef = useRef<HTMLDivElement>(null);
    const termObj = useRef<Terminal | null>(null);
    const commandBuf = useRef<string>('');

    useEffect(() => {
        if (!terminalRef.current || termObj.current) return;

        const term = new Terminal({
            theme: { background: '#18181B', foreground: '#D4D4D8', cursor: '#818CF8' },
            fontFamily: 'monospace',
            fontSize: 13,
            cursorBlink: true,
        });

        const fitAddon = new FitAddon();
        term.loadAddon(fitAddon);
        term.open(terminalRef.current);
        fitAddon.fit();

        term.writeln('\x1b[1;32mWelcome to CodeForge Integrated Terminal (Powered by Tauri & xterm.js)\x1b[0m');
        term.write('\r\n$ ');

        term.onData(async (chunk) => {
            // Very simple line buffer REPL
            if (chunk === '\r') {
                term.write('\r\n');
                const cmd = commandBuf.current.trim();
                commandBuf.current = '';

                if (cmd) {
                    try {
                        const output = await invoke<string>('execute_terminal_command', { commandStr: cmd });
                        if (output) term.write(output.replace(/\n/g, '\r\n'));
                    } catch (e: unknown) {
                        const errMsg = e instanceof Error ? e.message : String(e);
                        term.write(`\x1b[31mError: ${errMsg.replace(/\n/g, '\r\n')}\x1b[0m\r\n`);
                    }
                }
                term.write('\r\n$ ');
            } else if (chunk === '\x7F') { // Backspace
                if (commandBuf.current.length > 0) {
                    commandBuf.current = commandBuf.current.slice(0, -1);
                    term.write('\b \b');
                }
            } else {
                commandBuf.current += chunk;
                term.write(chunk);
            }
        });

        termObj.current = term;

        const handleResize = () => fitAddon.fit();
        window.addEventListener('resize', handleResize);

        // Small delay to ensure layout shifts are done
        setTimeout(() => fitAddon.fit(), 100);

        return () => {
            window.removeEventListener('resize', handleResize);
            term.dispose();
            termObj.current = null;
        };
    }, []);

    return (
        <div className="w-full h-full p-2 bg-[#18181B] flex flex-col">
            <div ref={terminalRef} className="flex-1 w-full h-full overflow-hidden" />
        </div>
    );
};
