import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useNow } from '../lib/clock';
import { removeAlert } from '../lib/organizer';
import { app, update, useApp } from '../lib/store';
import { when } from '../lib/time';
import { ask } from '../ui/ask';
import { LinkBtn, T } from '../ui/kit';
import { attempt } from '../ui/OrganizerToday';
import { Page, useCloseButton } from '../ui/page';
import { C } from '../ui/theme';

export default function Alerts() {
  useCloseButton();
  const alerts = useApp((s) => s.feed?.alerts ?? null), org = useApp((s) => s.session?.role === 'org'), online = useApp((s) => s.online), now = useNow();
  const [was] = useState(() => app().seenAlert);
  useEffect(() => { const top = Math.max(0, ...(alerts ?? []).map((a) => a.t)); if (top > app().seenAlert) update({ seenAlert: top }); }, [alerts]);
  return (
    <Page>
      {!online ? <T k="soft">No signal. New alerts come in when you have it.</T> : null}
      {alerts?.length ? <View>{alerts.map((a) => (
        <View key={a.id} style={{ paddingVertical: 16, gap: 5, borderBottomWidth: 1, borderBottomColor: C.line }}>
          <T k="small" style={{ color: a.t > was && !org ? C.sky : C.tan }}>{a.t > was && !org ? 'New. ' : ''}{when(a.t, now)}{a.to === 'teams' ? '. Teams only' : ''}</T>
          <T style={{ fontSize: 17, lineHeight: 25 }}>{a.text}</T>
          {org ? <LinkBtn color="#ffa79d" onPress={() => void ask('Take this alert down?', 'It disappears from the app. Phones that already showed it can’t unsee it.', 'Take it down', true).then((y) => { if (y) void attempt(() => removeAlert(a.id)); })}>Take it down</LinkBtn> : null}
        </View>
      ))}</View> : <T k="soft">Nothing yet. Messages from the organizers show up here.</T>}
    </Page>
  );
}
