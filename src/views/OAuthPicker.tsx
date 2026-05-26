import { Action, ActionPanel, Icon, List } from "@raycast/api";
import type { Capability, Worker } from "../lib/ntn";

export default function OAuthPicker({
  worker,
  capabilities,
  onPick,
}: {
  worker: Worker;
  capabilities: Capability[];
  onPick: (capability: Capability) => void;
}) {
  return (
    <List
      navigationTitle={`Start OAuth · ${worker.name}`}
      searchBarPlaceholder="Search OAuth capabilities"
    >
      {capabilities.map((cap) => (
        <List.Item
          key={cap.key}
          icon={Icon.Lock}
          title={cap.key}
          subtitle={cap._tag}
          actions={
            <ActionPanel>
              <Action
                title="Start OAuth"
                icon={Icon.Lock}
                onAction={() => onPick(cap)}
              />
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}
