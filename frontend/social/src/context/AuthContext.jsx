import {createContext,useContext,useEffect,useState} from 'react';import {api} from '../services/api';
const C=createContext(null);export const useAuth=()=>useContext(C);
export function AuthProvider({children}){const [token,setToken]=useState(localStorage.getItem('sc_token')||'');const [user,setUser]=useState(null);const [loading,setLoading]=useState(true);
 useEffect(()=>{if(!token){setLoading(false);return;}api('/auth/me',{token}).then(d=>setUser(d.user)).catch(()=>{localStorage.removeItem('sc_token');setToken('');}).finally(()=>setLoading(false));},[token]);
 const login=async(identity,password)=>{const d=await api('/auth/login',{method:'POST',body:JSON.stringify({identity,password})});localStorage.setItem('sc_token',d.token);setToken(d.token);setUser(d.user);return d.user;};
 const register=async(form)=>{const d=await api('/auth/register',{method:'POST',body:JSON.stringify(form)});localStorage.setItem('sc_token',d.token);setToken(d.token);setUser(d.user);return d.user;};
 const logout=()=>{localStorage.removeItem('sc_token');setToken('');setUser(null);};
 const refresh=async()=>{const d=await api('/auth/me',{token});setUser(d.user);};
 return <C.Provider value={{token,user,loading,login,register,logout,refresh,setUser}}>{children}</C.Provider>;
}
