import { useState } from "react";
import api from '../services/api';
import { useNavigate } from "react-router-dom";

function SignIn(){
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        try{
            const response = await api.post('/auth/signin',{
                email,
                password
            });

            const {token, user} = response.data;

            localStorage.setItem('token', token);
            console.log('Logged in user:', user);
            alert('Login successful');
            navigate('/dashboard');

        } catch (error){
            console.error('Login error:', error);

            const message = error.response?.data?.message || 'Unable to connect to server';
            alert (message);
        }

    };

    return(
        <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
            <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-lg">

                <div className="mb-8 text-center">
                    <h1 className="text-3xl font-bold text-blue-600">
                        Mini Jira
                    </h1>
                    <p className="mt-2 text-gray-500">
                        Log in to continue 
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">

                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            Email
                        </label>

                        <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Enter your email"
                        required
                        className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            Password
                        </label>

                        <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        required
                        className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    <button
                    type="submit"
                    className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700"
                    >
                        Sign In
                    </button>

               </form>

                <p className="mt-6 text-center text-sm text-gray-500">
                    Create an account!{' '}
                    <a
                    href="/signup"
                    className="font-medium text-blue-600 hover:underline"
                    >
                        Sign up
                    </a>
                </p>
            </div>
        </div>
    );

}

export default SignIn;