import { useEffect, useMemo, useState } from 'react';
import { Box, Flex, Text, IconButton, Button } from '@chakra-ui/react';
import { FiVolume2, FiRotateCcw } from 'react-icons/fi';
import GameShell from '../../GameShell';
import { REWARD, shuffle } from '../../utils';
import { useQuestionFlow, AnswerBar } from './common';

const isLetter = (ch) => /[a-z0-9'’-]/i.test(ch);

/** Xếp chữ cái: chạm các ô chữ theo đúng thứ tự để ghép thành từ (không cần bàn phím) */
export default function SpellGame({ items, settings, onFinish, onExit, onRestart }) {
  const list = useMemo(() => {
    const short = items.filter((it) => [...it.word].filter(isLetter).length <= 14);
    return shuffle(short.length ? short : items);
  }, [items]);
  const f = useQuestionFlow({ list, settings, onFinish });
  const q = f.item;
  const chars = useMemo(() => (q ? [...q.word.trim()] : []), [q]);
  const slots = useMemo(() => chars.map((ch, i) => ({ i, ch, letter: isLetter(ch) })).filter((x) => x.letter), [chars]);
  const [tiles, setTiles] = useState([]);
  const [filled, setFilled] = useState([]); // tile id theo thứ tự ô
  const [hints, setHints] = useState(2);

  useEffect(() => {
    if (!q) return;
    let t = shuffle(slots.map((s, k) => ({ id: k, ch: s.ch.toLowerCase() })));
    if (t.length > 1 && t.every((x, k) => x.id === k)) t = [...t.slice(1), t[0]]; // tránh trùng thứ tự đúng
    setTiles(t);
    setFilled([]);
    setHints(2);
    const s = setTimeout(() => f.say(q.word), 300);
    return () => clearTimeout(s);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  const used = new Set(filled);
  const built = filled.map((id) => tiles.find((t) => t.id === id)?.ch || '');
  const target = slots.map((s) => s.ch.toLowerCase().replace('’', "'"));

  useEffect(() => {
    if (!q || f.last || !slots.length || filled.length !== slots.length) return;
    f.answer(built.every((c, k) => c.replace('’', "'") === target[k]));
  }, [filled]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!q) return null;
  const tap = (t) => { if (!f.last && !used.has(t.id)) setFilled((x) => [...x, t.id]); };
  const undoAt = (k) => { if (!f.last) setFilled((x) => x.slice(0, k)); };
  const hint = () => {
    if (f.last || !hints) return;
    // bỏ phần sai phía sau (nếu có), rồi đặt chữ đúng tiếp theo
    let ok = 0;
    while (ok < filled.length && built[ok] === target[ok]) ok += 1;
    const keep = filled.slice(0, ok);
    const keepSet = new Set(keep);
    const need = target[ok];
    const tile = tiles.find((t) => !keepSet.has(t.id) && t.ch.replace('’', "'") === need);
    if (!tile) return;
    setFilled([...keep, tile.id]);
    setHints((h) => h - 1);
  };

  let slotIdx = -1;
  return (
    <GameShell coins={f.correctCount * REWARD.spell} current={f.results.length} total={list.length} label={`Từ ${Math.min(f.idx + 1, list.length)} / ${list.length}`}
      answered={f.results.length} onRestart={onRestart} onExit={onExit} onEnd={() => onFinish(f.results)} maxW="700px">
      <Box maxW="720px" mx="auto">
      <Box bg="app.card" borderRadius="28px" border="3px solid" borderColor="app.line" p={{ base: '18px', md: '28px' }} textAlign="center">
        <Text fontSize="15px" fontWeight={700} color="app.muted">Chạm chữ cái để xếp thành từ có nghĩa</Text>
        <Flex justify="center" align="center" gap="8px" mt="8px">
          <Text fontSize={{ base: '26px', md: '32px' }} fontWeight={900} data-testid="sp-meaning">{q.meaning}</Text>
          <IconButton aria-label="Nghe từ" icon={<FiVolume2 />} borderRadius="full" onClick={() => f.say(q.word)} />
        </Flex>

        <Flex justify="center" gap={{ base: '5px', md: '8px' }} mt="20px" wrap="wrap" data-testid="sp-slots">
          {chars.map((ch, i) => {
            if (!isLetter(ch)) return <Box key={i} w={ch === ' ' ? '18px' : 'auto'} fontSize="28px" fontWeight={800}>{ch === ' ' ? '' : ch}</Box>;
            slotIdx += 1;
            const k = slotIdx;
            const c = built[k];
            const wrong = f.last && c !== undefined && c !== target[k];
            return (
              <Box key={i} as="button" type="button" onClick={() => undoAt(k)} w={{ base: '38px', md: '48px' }} h={{ base: '48px', md: '58px' }}
                borderRadius="12px" border="3px solid" fontSize={{ base: '24px', md: '30px' }} fontWeight={900}
                borderColor={f.last ? (wrong ? '#EF5350' : '#23AC38') : c ? '#7C3AED' : '#CBD5E0'}
                bg={c ? (f.last ? (wrong ? '#FEE2E2' : '#DCFCE7') : '#F3E8FF') : 'app.cell'} color="#1A202C" aria-label={c ? `Bỏ chữ ${c}` : 'Ô trống'}>
                {c || ''}
              </Box>
            );
          })}
        </Flex>

        <Flex justify="center" gap={{ base: '8px', md: '12px' }} mt="26px" wrap="wrap">
          {tiles.map((t) => (
            <Box key={t.id} as="button" type="button" onClick={() => tap(t)} disabled={used.has(t.id) || Boolean(f.last)}
              w={{ base: '52px', md: '60px' }} h={{ base: '56px', md: '64px' }} borderRadius="16px" fontSize={{ base: '26px', md: '30px' }} fontWeight={900}
              bg={used.has(t.id) ? 'app.cell' : '#FFD54F'} color={used.has(t.id) ? 'transparent' : '#1A202C'}
              boxShadow={used.has(t.id) ? 'none' : '0 5px 0 0 #E0A800'} _active={{ transform: 'translateY(4px)', boxShadow: 'none' }}
              data-testid={`sp-tile-${t.ch}`} data-used={used.has(t.id) ? '1' : '0'}>
              {t.ch}
            </Box>
          ))}
        </Flex>

        {!f.last && (
          <Flex justify="center" gap="10px" mt="20px">
            <Button borderRadius="full" leftIcon={<FiRotateCcw />} onClick={() => setFilled([])} isDisabled={!filled.length}>Làm lại</Button>
            <Button borderRadius="full" onClick={hint} isDisabled={!hints}>💡 Gợi ý ({hints})</Button>
          </Flex>
        )}
        <AnswerBar last={f.last} item={q} settings={settings} onNext={f.next} onSpeak={f.say} />
      </Box>
      </Box>
    </GameShell>
  );
}
