import { useState, useEffect, useCallback } from "react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import { defaultPortfolioData } from "../defaultPortfolioData";
import { PortfolioContext } from "./usePortfolio";

const PORTFOLIO_ROW_ID = "main";
const ASSETS_BUCKET = "portfolio-assets";

/**
 * Deep-merge remote data with defaults so missing keys never break the UI.
 */
function mergeWithDefaults(remote) {
  if (!remote || typeof remote !== "object") return defaultPortfolioData;
  return {
    ...defaultPortfolioData,
    ...remote,
    profile: {
      ...defaultPortfolioData.profile,
      ...(remote.profile || {})
    },
    availability: {
      ...defaultPortfolioData.availability,
      ...(remote.availability || {})
    },
    experiences: Array.isArray(remote.experiences)
      ? remote.experiences
      : defaultPortfolioData.experiences,
    skills: Array.isArray(remote.skills)
      ? remote.skills
      : defaultPortfolioData.skills,
    projects: Array.isArray(remote.projects)
      ? remote.projects
      : defaultPortfolioData.projects,
    education: Array.isArray(remote.education)
      ? remote.education
      : defaultPortfolioData.education
  };
}

export function PortfolioProvider({ children }) {
  const [data, setData] = useState(defaultPortfolioData);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState(null);

  const refreshPortfolio = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const { data: row, error: fetchError } = await supabase
        .from("portfolio_content")
        .select("data")
        .eq("id", PORTFOLIO_ROW_ID)
        .maybeSingle();

      if (fetchError) throw fetchError;
      if (row?.data) {
        setData(mergeWithDefaults(row.data));
      }
    } catch (err) {
      console.error("Failed to fetch portfolio data from Supabase:", err);
      setError(err.message || "Failed to load live portfolio data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshPortfolio();
  }, [refreshPortfolio]);

  const savePortfolio = useCallback(async (updatedData) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error("Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.");
    }

    const payload = mergeWithDefaults(updatedData);
    const { error: upsertError } = await supabase
      .from("portfolio_content")
      .upsert(
        {
          id: PORTFOLIO_ROW_ID,
          data: payload,
          updated_at: new Date().toISOString()
        },
        { onConflict: "id" }
      );

    if (upsertError) throw upsertError;
    setData(payload);
    return payload;
  }, []);

  const uploadAsset = useCallback(async (file, folder = "resume") => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error("Supabase is not configured.");
    }

    const safeExt = file.name.split(".").pop()?.toLowerCase() || "bin";
    const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;

    const { error: uploadError } = await supabase.storage
      .from(ASSETS_BUCKET)
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: true,
        contentType: file.type || undefined
      });

    if (uploadError) throw uploadError;

    const { data: urlData } = supabase.storage
      .from(ASSETS_BUCKET)
      .getPublicUrl(filePath);

    return urlData.publicUrl;
  }, []);

  return (
    <PortfolioContext.Provider
      value={{
        data,
        loading,
        error,
        isSupabaseConfigured,
        refreshPortfolio,
        savePortfolio,
        uploadAsset
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
}
