import { useEffect, useState } from "react";
import axios from "axios";
import { api } from "@/lib/api";

export function useTemplates() {
  const [templates, setTemplates] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    api.get("/templates/meta")
      .then(res => {
        // Assuming response is { templates: [ { name: "template1" }, ... ] }
        const names = Array.isArray(res.data.templates)
          ? res.data.templates.map(t => t.name)
          : [];
        setTemplates(names);
      })
      .catch(() => setTemplates([]))
      .finally(() => setLoading(false));
  }, []);

  return { templates, loading };
}