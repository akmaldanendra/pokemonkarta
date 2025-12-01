'use client';
import { useState } from 'react';
import { supabase } from '@/utils/supabase';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isRegister, setIsRegister] = useState(false); // Toggle Login/Register

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    let error;
    if (isRegister) {
      // Logic Register
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      });
      error = signUpError;
      if (!error) alert('Register sukses! Silakan login.');
    } else {
      // Logic Login
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      error = signInError;
      if (!error) router.push('/'); // Lempar ke Map
    }

    if (error) alert(error.message);
    setLoading(false);
  };

  return (
    <div className="h-screen w-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-96">
        <h1 className="text-2xl font-bold text-center mb-6 text-gray-800">
          {isRegister ? 'Daftar Trainer 🎒' : 'Login Trainer 🧢'}
        </h1>
        
        <form onSubmit={handleAuth} className="flex flex-col gap-4">
          <input
            type="email"
            placeholder="Email"
            className="input input-bordered w-full bg-white text-black"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            className="input input-bordered w-full bg-white text-black"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          
          <button 
            type="submit" 
            className={`btn btn-primary w-full ${loading ? 'loading' : ''}`}
            disabled={loading}
          >
            {isRegister ? 'Daftar Sekarang' : 'Masuk Game'}
          </button>
        </form>

        <p className="text-center mt-4 text-sm text-gray-600">
          {isRegister ? 'Udah punya akun?' : 'Belum jadi Trainer?'}
          <span 
            className="text-blue-600 cursor-pointer font-bold ml-1"
            onClick={() => setIsRegister(!isRegister)}
          >
            {isRegister ? 'Login aja' : 'Daftar sini'}
          </span>
        </p>
      </div>
    </div>
  );
}