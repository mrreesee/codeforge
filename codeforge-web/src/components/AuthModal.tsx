"use client";

import React, { useState } from 'react';
import { Lock, Mail, User, ArrowRight, Github } from 'lucide-react';

export const AuthModal: React.FC<{ onSuccess: (token: string, username: string) => void }> = ({ onSuccess }) => {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [username, setUsername] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        const endpoint = isLogin ? '/api/v1/auth/login' : '/api/v1/auth/register';
        const payload = isLogin
            ? { email, password }
            : { username, email, password };

        try {
            const res = await fetch(`http://localhost:5152${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Authentication failed');
            }

            if (isLogin) {
                // If login, save token
                localStorage.setItem('codeforge_token', data.token);
                localStorage.setItem('codeforge_username', data.user.username);
                onSuccess(data.token, data.user.username);
            } else {
                // If register, switch to login
                setIsLogin(true);
                setError('Registration successful! Please login.');
            }
        } catch (err: unknown) {
            if (err instanceof Error) {
                setError(err.message);
            } else {
                setError("An unknown error occurred.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <div className="bg-[#18181B] border border-[#27272A] rounded-2xl w-full max-w-md p-8 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>

                <h2 className="text-3xl font-bold text-white text-center mb-2">CodeForge</h2>
                <p className="text-gray-400 text-center mb-8">
                    {isLogin ? 'Welcome back! Login to your account.' : 'Create an account to start collaborating.'}
                </p>

                {error && (
                    <div className={`p-3 rounded-lg text-sm font-medium mb-6 ${error.includes('successful') ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    {!isLogin && (
                        <div className="relative">
                            <User size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                            <input
                                type="text"
                                placeholder="Username"
                                required
                                value={username}
                                onChange={e => setUsername(e.target.value)}
                                className="w-full bg-[#27272A]/50 border border-[#3F3F46]/50 text-gray-200 rounded-lg pl-10 pr-4 py-3 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all placeholder:text-gray-500"
                            />
                        </div>
                    )}

                    <div className="relative">
                        <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                        <input
                            type="email"
                            placeholder="Email address"
                            required
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            className="w-full bg-[#27272A]/50 border border-[#3F3F46]/50 text-gray-200 rounded-lg pl-10 pr-4 py-3 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all placeholder:text-gray-500"
                        />
                    </div>

                    <div className="relative">
                        <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                        <input
                            type="password"
                            placeholder="Password"
                            required
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            className="w-full bg-[#27272A]/50 border border-[#3F3F46]/50 text-gray-200 rounded-lg pl-10 pr-4 py-3 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all placeholder:text-gray-500"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 rounded-lg mt-2 transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
                    >
                        {loading ? 'Processing...' : (isLogin ? 'Login' : 'Create Account')}
                        {!loading && <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />}
                    </button>
                </form>

                <div className="mt-6 flex items-center justify-between">
                    <span className="h-px bg-[#27272A] flex-1"></span>
                    <span className="text-gray-500 text-sm px-4">OR</span>
                    <span className="h-px bg-[#27272A] flex-1"></span>
                </div>

                <button
                    type="button"
                    className="w-full bg-[#27272A] hover:bg-[#3F3F46] text-white font-medium py-3 rounded-lg mt-6 transition-all border border-[#3F3F46]/50 flex items-center justify-center gap-3"
                >
                    <Github size={20} />
                    Continue with GitHub
                </button>

                <p className="text-center text-gray-400 mt-8 text-sm">
                    {isLogin ? "Don't have an account?" : "Already have an account?"}
                    <button
                        onClick={() => { setIsLogin(!isLogin); setError(''); }}
                        className="text-indigo-400 font-semibold ml-2 hover:text-indigo-300"
                    >
                        {isLogin ? "Sign up" : "Log in"}
                    </button>
                </p>
            </div>
        </div>
    );
};
