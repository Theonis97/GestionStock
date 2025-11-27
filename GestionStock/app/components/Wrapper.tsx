import React from "react";
import { ToastContainer } from 'react-toastify';
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";

type WrapperProps = {
    children: React.ReactNode
}

const Wrapper = ({ children }: WrapperProps)=>{
    return (
        <div className="flex h-screen bg-base-200">
            <Sidebar />
            <div className="flex-1 flex flex-col overflow-hidden">
                {/* Navbar en haut */}
                <Navbar />
                
                {/* Contenu principal */}
                <div className="flex-1 overflow-auto">
                    <div className="p-6">
                        {children}
                    </div>
                </div>
            </div>
            <ToastContainer
                position='top-right'
                autoClose={5000}
                hideProgressBar={false}
                newestOnTop={false}
                closeOnClick
                pauseOnHover
                draggable
            />
        </div>
    )
}

export default Wrapper