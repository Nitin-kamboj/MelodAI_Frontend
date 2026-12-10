import { useState, useEffect, useCallback } from "react";
import { Link } from "@tanstack/react-router";
import { SignIn } from "../Modals/Sign-in";
import { Register } from "../Modals/Register";
import { RefreshToken } from "../utils/RefreshAccessToken";

export function Navbar() {
  const [isLogged, setIsLogged] = useState(!!localStorage.getItem("token"));
  const [credits, setCredits] = useState(0);
  const [activeModal, setActiveModal] = useState(null); // 'signin', 'register', or null

  const API_BASE = import.meta.env.VITE_HTTP || "http://localhost:8081";

  const syncAuthAndCredits = useCallback(async () => {
    let token = localStorage.getItem("token");
    const refreshToken = localStorage.getItem("refreshToken");

    if (!token && !refreshToken) {
      setIsLogged(false);
      setCredits(0);
      return;
    }

    try {
      // 1. Only refresh immediately if the access token is completely missing
      if (!token && refreshToken) {
        token = await RefreshToken();
      }

      // 2. Try fetching credits with the current access token first
      let response = await fetch(`${API_BASE}/api/credits`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      // 3. Only call RefreshToken() if the backend rejected the token (401)
      if (response.status === 401 && refreshToken) {
        token = await RefreshToken();
        response = await fetch(`${API_BASE}/api/credits`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      }

      if (!response.ok) {
        throw new Error("Failed to fetch credits");
      }

      const data = await response.json();
      setCredits(data.credits);
      setIsLogged(true);
    } catch (error) {
      console.error("Session expired:", error);
      setIsLogged(false);
      setCredits(0);
    }
  }, [API_BASE]);

  useEffect(() => {
    syncAuthAndCredits();
  }, [isLogged, syncAuthAndCredits]);

  useEffect(() => {
    const handleCreditsRefresh = () => {
      syncAuthAndCredits();
    };

    window.addEventListener("credits:refresh", handleCreditsRefresh);
    return () => {
      window.removeEventListener("credits:refresh", handleCreditsRefresh);
    };
  }, [syncAuthAndCredits]);

  const handleLogOut = async () => {
    try {
      const token = localStorage.getItem("token");

      if (token) {
        await fetch(`${API_BASE}/api/user/logout`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      }
    } catch (err) {
      console.error("Logout backend call failed with error:", err);
    } finally {
      localStorage.removeItem("token");
      localStorage.removeItem("refreshToken");
      setIsLogged(false);
      window.location.href = "/";
    }
  };

  return (
    <>
      <nav className="w-full bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between shadow-xs sticky top-0 z-50">
        {/* Logo container */}
        <div className="flex items-center">
          <Link to="/" className="flex items-center gap-2 cursor-pointer">
            <div className="w-8 h-8 rounded-lg bg-violet-600 flex items-center justify-center text-white font-bold text-sm shadow-sm">
              M
            </div>
            <span className="font-bold tracking-tight text-slate-900 text-lg">
              MelodAI
            </span>
          </Link>
        </div>

        {/* Nav Items & Controls */}
        <div className="flex items-center space-x-6 text-slate-600 font-medium text-sm">
          {/* Navigation Links using TanStack Router */}
          <Link
            to="/dashboard"
            className="hover:text-slate-950 transition-colors [&.active]:text-violet-600"
          >
            Home
          </Link>
          <Link
            to="/music"
            className="hover:text-slate-950 transition-colors [&.active]:text-violet-600"
          >
            Music Library
          </Link>

          {/* Buy Credits Button */}
          <Link
            to="/checkout"
            className="border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 px-4 py-1.5 rounded-full transition-colors cursor-pointer font-medium text-xs shadow-2xs [&.active]:border-violet-600 [&.active]:text-violet-600"
          >
            Buy Credits
          </Link>

          {/* Credits Counter Display */}
          <div className="border border-slate-200 px-3.5 py-1.5 rounded-full bg-slate-50 text-slate-700 text-xs">
            Credits:{" "}
            <span className="font-semibold text-violet-600">{credits}</span>
          </div>

          {/* Search Bar */}
          <div className="flex items-center">
            <input
              type="text"
              placeholder="Search tracks..."
              className="border border-slate-300 rounded-full px-4 py-1.5 text-xs bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent placeholder-slate-400 w-44 transition-all"
            />
          </div>

          {/* Log In / Log Out Button */}
          <div>
            {isLogged ? (
              <button
                className="px-5 py-1.5 rounded-full transition-colors text-xs font-semibold cursor-pointer bg-violet-600 hover:bg-violet-700 text-white shadow-xs"
                onClick={() => {
                  handleLogOut();
                }}
              >
                Logout
              </button>
            ) : (
              <button
                onClick={() => setActiveModal("signin")}
                className="px-5 py-1.5 rounded-full transition-colors text-xs font-semibold cursor-pointer bg-violet-600 hover:bg-violet-700 text-white shadow-xs"
              >
                Log In
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* Inline Modal Backdrop & Container */}
      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm px-4">
          <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            {/* Close (X) Button */}
            <button
              onClick={() => setActiveModal(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 font-bold text-lg w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors cursor-pointer z-10"
            >
              ✕
            </button>

            {/* Render SignIn or Register based on state */}
            {activeModal === "signin" && (
              <SignIn
                onSwitchToRegister={() => setActiveModal("register")}
                onSuccess={() => {
                  setIsLogged(true);
                  setActiveModal(null);
                }}
              />
            )}

            {activeModal === "register" && (
              <Register
                onSwitchToSignIn={() => setActiveModal("signin")}
                onSuccess={() => setActiveModal("signin")}
              />
            )}
          </div>
        </div>
      )}
    </>
  );
}