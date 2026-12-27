import { useEffect, useMemo } from 'react';
import { Box, Grid, Text, IconButton } from '@chakra-ui/react';
import { FiVolume2 } from 'react-icons/fi';
import GameShell from '../../GameShell';
import { REWARD, shuffle } from '../../utils';
import { useQuestionFlow, AnswerBar, BigChoice, pickOthers } from './common';

/** Nghe và chọn: nghe từ tiếng Anh, chạm vào nghĩa đúng trong 4 thẻ lớn */
export default function ListenPickGame({ items, pool = [], settings, onFinish, onExit, onRestart }) {
  const list = useMemo(() => shuffle(items).map((it) => ({
    ...it, options: shuffle([it, ...pickOthers(it, [...items, ...pool], 'meaning', 3)]),
  })), [items, pool]);
  const f = useQuestionFlow({ list, settings, onFinish });
  const q = f.item;
  useEffect(() => { if (q) { const t = setTimeout(() => f.say(q.word), 300); return () => clearTimeout(t); } return undefined; }, [q]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!q) return null;
  const st = (o) => (!f.last ? 'idle' : o.id === q.id ? 'right' : f.last.choice === o.id ? 'wrong' : 'dim');

  return (
    <GameShell coins={f.correctCount * REWARD.listenpick} current={f.results.length} total={list.length} label={`Câu ${Math.min(f.idx + 1, list.length)} / ${list.length}`}
      answered={f.results.length} onRestart={onRestart} onExit={onExit} onEnd={() => onFinish(f.results)}>
      <Box maxW="640px" mx="auto">
      <Box bg="app.card" borderRadius="28px" border="3px solid" borderColor="app.line" p={{ base: '20px', md: '28px' }} textAlign="center">
        <Text fontSize="17px" fontWeight={800}>Nghe và chọn nghĩa đúng</Text>
        <IconButton aria-label="Nghe lại" icon={<FiVolume2 size={40} />} w="110px" h="110px" mt="14px" borderRadius="full" bg="#1CB0F6" color="white"
          boxShadow="0 6px 0 0 #1899D6" _hover={{ bg: '#18A3E4' }} onClick={() => f.say(q.word)} data-testid="lp-play" />
        <Text fontSize="13px" color="app.muted" mt="8px">Bấm loa để nghe lại</Text>
        <Grid templateColumns={{ base: '1fr', sm: '1fr 1fr' }} gap="14px" mt="20px">
          {q.options.map((o) => (
            <BigChoice key={o.id} state={st(o)} onClick={() => f.answer(o.id === q.id, o.id)} testId={o.id === q.id ? 'lp-right' : 'lp-opt'}>{o.meaning}</BigChoice>
          ))}
        </Grid>
        <AnswerBar last={f.last} item={q} settings={settings} onNext={f.next} onSpeak={f.say} />
      </Box>
      </Box>
    </GameShell>
  );
}
