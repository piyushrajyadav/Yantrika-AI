"use client";

import { useEffect, useState, FormEvent } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Key, Settings, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { api } from "@/lib/api";

export default function SettingsPage() {
  const [apiKey, setApiKey] = useState("");
  const [savedKey, setSavedKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api
      .getSettings()
      .then((data) => setSavedKey(data.groq_api_key || ""))
      .catch(() => {});
  }, []);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setSaved(false);
    try {
      await api.updateSettings({ groq_api_key: apiKey });
      setSavedKey(apiKey.length > 12 ? apiKey.slice(0, 8) + "..." + apiKey.slice(-4) : "***");
      setApiKey("");
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-bold flex items-center gap-3">
          <Settings className="w-7 h-7 text-muted-foreground" />
          Settings
        </h1>
        <p className="text-muted-foreground mt-1">
          Manage your API keys and preferences.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card className="glass-strong">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Key className="w-5 h-5 text-yellow-400" />
              API Keys
            </CardTitle>
            <CardDescription>
              Configure your Groq API key for AI inference.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {savedKey && (
              <div className="mb-6">
                <p className="text-sm text-muted-foreground mb-1">
                  Current key
                </p>
                <div className="glass rounded-lg px-4 py-2.5 font-mono text-sm">
                  {savedKey}
                </div>
              </div>
            )}

            <Separator className="mb-6" />

            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="apiKey">
                  {savedKey ? "Update" : "Add"} Groq API Key
                </Label>
                <Input
                  id="apiKey"
                  type="password"
                  placeholder="gsk_..."
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  required
                />
              </div>

              <div className="flex items-center gap-3">
                <Button type="submit" variant="default" disabled={loading}>
                  {loading ? "Saving..." : "Save Key"}
                </Button>
                {saved && (
                  <motion.span
                    initial={{ opacity: 0, x: -5 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center gap-1 text-sm text-green-400"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Saved successfully
                  </motion.span>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <Card className="glass">
          <CardContent className="p-6 flex items-start gap-4">
            <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5 text-green-400" />
            </div>
            <div>
              <h3 className="font-semibold mb-1">Security</h3>
              <p className="text-sm text-muted-foreground">
                API keys are stored securely and never exposed in the UI. Only a
                masked version is displayed after saving.
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
