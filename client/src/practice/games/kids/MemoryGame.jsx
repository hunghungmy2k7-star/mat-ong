import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Grid, Text } from '@chakra-ui/react';
import GameShell from '../../GameShell';
import { REWARD, shuffle } from '../../utils';
import { playSound } from '../../sound';
import { showMeme } from '../../meme';
import { speakWord } from '../../../speech';
import { useAuth } from '../../../auth/AuthContext';
import { NotEnough } from './common';

const PER_ROUND = 6;

/** Lật thẻ trí nhớ: lật 2 thẻ, tìm cặp từ tiếng Anh – nghĩa tiếng Việt. Từ nào tìm được mà không lật nhầm thì tính đúng. */
export default function MemoryGame({ items, settings, onFinish, onExit, onRestart }) {
  const { user } = useAuth();
  const s = user?.settings || {};
  const rounds = useMemo(() => {
    const all = shuffle(items);
    const r = [];
    for (let i = 0; i < all.length; i += PER_ROUND) r.push(all.slice(i, i + PER_ROUND));
    if (r.length > 1 && r[r.length - 1].length < 2) r[r.length - 2].push(...r.pop());
    return r;
  }, [items]);
  const [round, setRound] = useState(0);
  const cur = rounds[round] || [];
  const cards = useMemo(() => shuffle(cur.flatMap((it) => [
    { key: `w${it.id}`, id: it.id, side: 'word', text: it.word },
    { key: `m${it.id}`, id: it.id, side: 'meaning', text: it.meaning },
  ])), [cur]);
  const [open, setOpen] = useState([]); // key
  const [matched, setMatched] = useState(new Set()); // id
  const [last, setLast] = useState(null);
  const mistakes = useRef(new Set());
  const results = useRef([]);
  const done = useRef(false);
  const total = items.length;

  useEffect(() => { setOpen([]); setMatched(new Set()); setLast(null); }, [round]);

  const flip = (c) => {
    if (open.length >= 2 || open.includes(c.key) || matched.has(c.id)) return;
    const nextOpen = [...open, c.key];
    setOpen(nextOpen);
    if (c.side === 'word') speakWord(c.text, s);
    if (nextOpen.length < 2) return;
    const [a, b] = nextOpen.map((k) => cards.find((x) => x.key === k));
    if (a.id === b.id) {
      const it = cur.find((x) => x.id === a.id);
      playSound('correct', settings);
      showMeme(true);
      speakWord(it.word, s);
      results.current.push({ item: it, correct: !mistakes.current.has(it.id) });
      setLast(it);
      const m = new Set(matched).add(a.id);
      setTimeout(() => {
        setMatched(m);
        setOpen([]);
        if (m.size === cur.length) {
          setTimeout(() => {
            if (round + 1 < rounds.length) setRound((r) => r + 1);
            else if (!done.current) { done.current = true; onFinish(results.current); }
          }, 1200);
        }
      }, 500);
    } else {
      playSound('wrong', settings);
      mistakes.current.add(a.id);
      mistakes.current.add(b.id);
      setTimeout(() => setOpen([]), 1100);
    }
  };

  if (total < 2) return <GameShell coins={0} current={0} total={1} label="Lật thẻ" answered={0} onRestart={onRestart} onExit={onExit} onEnd={onExit}><NotEnough need={2} onExit={onExit} /></GameShell>;
  const correct = results.current.filter((r) => r.correct).length;
  const cols = cards.length <= 8 ? 4 : cards.length <= 12 ? 4 : 5;

  return (
    <GameShell coins={correct * REWARD.memory} current={results.current.length} total={total} label={`Vòng ${round + 1}/${rounds.length} · Tìm được ${matched.size}/${cur.length}`}
      answered={results.current.length} onRestart={onRestart} onExit={onExit} onEnd={() => onFinish(results.current)} maxW="760px">
      <Box maxW="780px" mx="auto">
      <Text textAlign="center" fontWeight={800} fontSize="17px" mb="12px">Lật 2 thẻ để tìm cặp: từ tiếng Anh 🇬🇧 và nghĩa tiếng Việt 🇻🇳</Text>
      <Grid templateColumns={{ base: 'repeat(3, 1fr)', sm: `repeat(${cols}, 1fr)` }} gap={{ base: '10px', md: '14px' }} data-testid="mem-grid">
        {cards.map((c) => {
          const isOpen = open.includes(c.key);
          const isDone = matched.has(c.id);
          const face = isOpen || isDone;
          return (
            <Box key={c.key} as="button" type="button" onClick={() => flip(c)} h={{ base: '92px', md: '112px' }} borderRadius="20px" p="8px"
              border="3px solid" borderColor={isDone ? '#23AC38' : face ? (c.side === 'word' ? '#7C3AED' : '#1CB0F6') : '#E0A800'}
              bg={isDone ? '#DCFCE7' : face ? 'white' : '#FFD54F'} color="#1A202C" boxShadow={face ? 'none' : '0 5px 0 0 #E0A800'}
              opacity={isDone ? 0.75 : 1} transition="all .2s" visibility={isDone && !isOpen ? 'visible' : 'visible'}
              data-testid={`mem-${c.side}-${c.id}`} data-open={face ? '1' : '0'} aria-label={face ? c.text : 'Thẻ úp'}>
              {face ? (
                <Text fontSize={{ base: c.text.length > 14 ? '13px' : '16px', md: c.text.length > 14 ? '15px' : '19px' }} fontWeight={800} lineHeight="1.15" wordBreak="break-word">
                  {c.side === 'word' ? '🇬🇧 ' : '🇻🇳 '}{c.text}
                </Text>
              ) : <Text fontSize="34px">🍯</Text>}
            </Box>
          );
        })}
      </Grid>
      {last && (
        <Text textAlign="center" mt="16px" fontSize="20px" fontWeight={800} color="#15803D" data-testid="mem-last">
          ✓ {last.word}{last.ipa ? ` ${last.ipa}` : ''} = {last.meaning}
        </Text>
      )}
      </Box>
    </GameShell>
  );
}
