import { BookOpen, Search, ThumbsUp, Eye } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface ArticleRow {
  id: string;
  title: string;
  content: string;
  category: string;
  views_count: number;
  tags: string[];
  created_at: string;
}

export default function KnowledgeBase() {
  const [search, setSearch] = useState("");
  const [articles, setArticles] = useState<ArticleRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.from("knowledge_articles").select("*").eq("is_published", true).order("views_count", { ascending: false });
      if (data) setArticles(data as ArticleRow[]);
      setLoading(false);
    };
    load();
  }, []);

  const filtered = articles.filter(
    (a) => a.title.toLowerCase().includes(search.toLowerCase()) || a.category.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="flex items-center justify-center h-64"><div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Base de connaissances</h1>
        <p className="text-sm text-muted-foreground mt-1">Solutions et guides pour les problèmes IT courants</p>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input type="text" placeholder="Rechercher un article..." value={search} onChange={(e) => setSearch(e.target.value)}
          className="h-10 w-full rounded-lg border border-input bg-card pl-9 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((article) => (
            <div key={article.id} className="rounded-xl border border-border bg-card p-5 shadow-card hover:shadow-elevated transition-shadow cursor-pointer">
              <div className="flex items-start justify-between mb-2">
                <span className="inline-flex items-center rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-foreground">{article.category}</span>
                <BookOpen className="h-4 w-4 text-muted-foreground" />
              </div>
              <h3 className="text-sm font-semibold text-foreground mb-1">{article.title}</h3>
              <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{article.content}</p>
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{article.views_count}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 text-muted-foreground text-sm">Aucun article publié</div>
      )}
    </div>
  );
}
