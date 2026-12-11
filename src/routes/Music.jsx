import { useCallback, useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { RefreshToken } from "../utils/RefreshAccessToken";

export const Route = createFileRoute("/Music")({
  component: Music,
});

export function Music() {
  const [music, setMusic] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [requiresAuth, setRequiresAuth] = useState(false);
  const [playingId, setPlayingId] = useState(null);
  const navigate = useNavigate();

  const API_BASE = import.meta.env.VITE_HTTP || "http://localhost:8081";

  const fetchUserLibrary = useCallback(async () => {
    let token = localStorage.getItem("token");
    const refreshToken = localStorage.getItem("refreshToken");

    if (!token && !refreshToken) {
      setRequiresAuth(true);
      setLoading(false);
      return;
    }

    try {
      setRequiresAuth(false);
      setError(null);

      if (!token && refreshToken) {
        token = await RefreshToken();
      }

      let response = await fetch(`${API_BASE}/api/music/my-library`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401 && refreshToken) {
        token = await RefreshToken();
        response = await fetch(`${API_BASE}/api/music/my-library`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      }

      if (response.status === 401 || response.status === 403) {
        setRequiresAuth(true);
        return;
      }

      if (!response.ok) {
        throw new Error("Could not load your music tracks.");
      }

      const data = await response.json();
      const visibleTracks = data.filter(
        (track) =>
          track.status === "PENDING" ||
          track.status === "PROCESSING" ||
          (track.status === "COMPLETED" && track.filePath !== null)
      );

      setMusic(visibleTracks);
    } catch (err) {
      if (!localStorage.getItem("token") && !localStorage.getItem("refreshToken")) {
        setRequiresAuth(true);
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [API_BASE]);

  useEffect(() => {
    fetchUserLibrary();
  }, [fetchUserLibrary]);

  // Poll every 4 seconds only while at least one track is still generating
  useEffect(() => {
    const hasInProgress = music.some(
      (track) => track.status === "PENDING" || track.status === "PROCESSING"
    );

    if (!hasInProgress) return;

    const intervalId = setInterval(() => {
      fetchUserLibrary();
    }, 4000);

    return () => clearInterval(intervalId);
  }, [music, fetchUserLibrary]);

  const handlePlay = (id) => {
    setPlayingId(playingId === id ? null : id);
  };

  const handleCreateMusic = () => {
    navigate({ to: "/CreateMusic" });
  };

  if (loading) {
    return (
      <div className="w-full max-w-6xl mx-auto px-6 py-24 text-center">
        <p className="text-slate-500 text-lg font-medium">
          Loading your library...
        </p>
      </div>
    );
  }

  if (requiresAuth) {
    return (
      <div className="w-full max-w-6xl mx-auto px-6 py-24">
        <div className="max-w-md mx-auto text-center bg-white rounded-2xl border border-slate-200 p-8 shadow-xs">
          <h2 className="text-xl font-semibold text-slate-900 mb-2">
            Sign in to see your music playlist
          </h2>
          <p className="text-sm text-slate-500 mb-6">
            Log in with your MelodAI account to view and play your generated tracks.
          </p>
          <button
            type="button"
            onClick={() => navigate({ to: "/Dashboard" })}
            className="px-5 py-2.5 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium transition-colors cursor-pointer"
          >
            Go to Home &amp; Sign In
          </button>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full max-w-6xl mx-auto px-6 py-24 text-center">
        <p className="text-red-500 text-lg font-medium">Error: {error}</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-semibold tracking-wide text-slate-800">
          My Music Library
        </h1>
        <button
          onClick={handleCreateMusic}
          className="border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-medium px-6 py-2.5 rounded-full shadow-xs transition-colors tracking-wide cursor-pointer"
        >
          CREATE MUSIC
        </button>
      </div>

      {music.length === 0 ? (
        <div className="text-center py-24 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <p className="text-slate-500 text-base font-medium">
            No completed tracks available yet.
          </p>
          <button
            onClick={handleCreateMusic}
            className="mt-4 text-sm font-semibold text-violet-600 hover:underline cursor-pointer"
          >
            Generate your first track →
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {music.map((track) => {
            const isGenerating =
              track.status === "PENDING" || track.status === "PROCESSING";
            const isPlaying = playingId === track.id;

            return (
              <div
                key={track.id}
                className="flex flex-col border border-slate-200 bg-white rounded-xl shadow-xs overflow-hidden hover:shadow-md transition-shadow"
              >
                {isGenerating ? (
                  <div className="h-44 bg-violet-50 flex flex-col items-center justify-center gap-2 px-4 text-center">
                    <div className="w-8 h-8 border-2 border-violet-600 border-t-transparent rounded-full animate-spin" />
                    <span className="text-xs font-medium text-violet-700 tracking-wide">
                      Generating audio...
                    </span>
                  </div>
                ) : (
                  <div
                    onClick={() => handlePlay(track.id)}
                    className="h-44 bg-slate-100 flex items-center justify-center cursor-pointer group hover:bg-slate-200 transition-colors relative"
                  >
                    <div className="w-12 h-12 rounded-full border border-slate-300 bg-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                      {isPlaying ? (
                        <div className="w-4 h-4 bg-slate-800 rounded-xs"></div>
                      ) : (
                        <div className="w-0 h-0 border-t-[8px] border-t-transparent border-l-[12px] border-l-slate-800 border-b-[8px] border-b-transparent ml-1"></div>
                      )}
                    </div>
                  </div>
                )}

                {!isGenerating && isPlaying && track.filePath && (
                  <audio
                    src={track.filePath}
                    autoPlay
                    controls
                    className="w-full mt-2 px-2"
                  />
                )}

                <div className="border-t border-slate-100 py-3 px-4 bg-white text-center font-medium text-slate-800 tracking-wider text-sm truncate">
                  {track.title || "Untitled Track"}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}