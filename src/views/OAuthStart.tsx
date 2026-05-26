import {
  Action,
  ActionPanel,
  Detail,
  Icon,
  Toast,
  open,
  showToast,
} from "@raycast/api";
import { useEffect, useRef, useState } from "react";
import {
  streamOAuthStart,
  type Capability,
  type StreamHandle,
  type Worker,
} from "../lib/ntn";

const URL_RE = /https?:\/\/\S+/;

export default function OAuthStartView({
  worker,
  capability,
}: {
  worker: Worker;
  capability: Capability;
}) {
  const [output, setOutput] = useState("");
  const [exitCode, setExitCode] = useState<number | null | undefined>(
    undefined,
  );
  const [isRunning, setIsRunning] = useState(true);
  const [authUrl, setAuthUrl] = useState<string | null>(null);
  const handleRef = useRef<StreamHandle | null>(null);

  useEffect(() => {
    let cancelled = false;
    let opened = false;
    setOutput("");
    setAuthUrl(null);
    setExitCode(undefined);
    setIsRunning(true);
    const handle = streamOAuthStart(worker.workerId, capability.key, {
      onChunk: (chunk) => {
        if (cancelled) return;
        setOutput((prev) => prev + chunk);
        if (!opened) {
          const match = chunk.match(URL_RE);
          if (match) {
            opened = true;
            const url = match[0];
            setAuthUrl(url);
            void open(url);
            void showToast({
              style: Toast.Style.Success,
              title: "OAuth flow opened in browser",
              message: capability.key,
            });
          }
        }
      },
      onClose: (code) => {
        if (cancelled) return;
        setExitCode(code);
        setIsRunning(false);
      },
      onError: (err) => {
        if (cancelled) return;
        setOutput((prev) => prev + `\n[error] ${err.message}\n`);
        setIsRunning(false);
      },
    });
    handleRef.current = handle;
    return () => {
      cancelled = true;
      handle.cancel();
    };
  }, [worker.workerId, capability.key]);

  const statusLine = isRunning
    ? authUrl
      ? `_Browser opened. Waiting for callback…_`
      : "_Starting OAuth…_"
    : authUrl
      ? `_Process finished (exit ${exitCode ?? "?"})._`
      : `_Process finished without returning a URL (exit ${exitCode ?? "?"})._`;

  const markdown =
    `### Start OAuth · ${capability.key}\n` +
    `Worker: \`${worker.name}\`\n\n` +
    (authUrl ? `Auth URL: <${authUrl}>\n\n` : "") +
    "### Output\n\n" +
    (output ? "```\n" + output + "\n```" : "_Waiting for output…_") +
    `\n\n${statusLine}`;

  return (
    <Detail
      isLoading={isRunning}
      navigationTitle={`Start OAuth · ${capability.key}`}
      markdown={markdown}
      actions={
        <ActionPanel>
          {authUrl ? (
            <Action.OpenInBrowser title="Open Auth URL" url={authUrl} />
          ) : null}
          {authUrl ? (
            <Action.CopyToClipboard title="Copy Auth URL" content={authUrl} />
          ) : null}
          <Action.CopyToClipboard title="Copy Output" content={output} />
          {isRunning ? (
            <Action
              title="Cancel OAuth"
              icon={Icon.Stop}
              style={Action.Style.Destructive}
              onAction={() => handleRef.current?.cancel()}
            />
          ) : null}
        </ActionPanel>
      }
    />
  );
}
