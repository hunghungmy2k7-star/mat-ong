import { useMemo } from 'react';
import { Box, Flex, Grid, Text, IconButton } from '@chakra-ui/react';
import { FiVolume2 } from 'react-icons/fi';
import GameShell from '../../GameShell';
import { REWARD, shuffle } from '../../utils';
import { useQuestionFlow, AnswerBar, BigChoice, pickOthers } from './common';

/** Đúng hay Sai: hiện từ tiếng Anh + một nghĩa, bé chỉ cần bấm ĐÚNG hoặc SAI */
export default function TrueFalseGame({ items, pool = [], settings, onFinish, onExit, onRestart }) {
  const list = useMemo(() => shuffle(items).map((it) => {
    const other = pickOthers(it, [...items, ...pool], 'meaning', 1)[0];
    const truth = !other || Math.random() < 0.5;
    return { ...it, shown: truth ? it.meaning : other.meaning, truth };
  }), [items, pool]);
  const f = useQuestionFlow({ list, settings, onFinish });
  const q = f.item;
  if (!q) return null;
  const pick = (saysTrue) => f.answer(saysTrue === q.truth, saysTrue);
  const st = (val) => (!f.last ? 'idle' : val === q.truth ? 'right' : f.last.choice === val ? 'wrong' : 'dim');

  return (
    <GameShell coins={f.correctCount * REWARD.truefalse} current={f.results.length} total={list.length} label={`Câu ${Math.min(f.idx + 1, list.length)} / ${list.length}`}
      answered={f.results.length} onRestart={onRestart} onExit={onExit} onEnd={() => onFinish(f.results)}>
      <Box maxW="600px" mx="auto">
      <Box bg="app.card" borderRadius="28px" border="3px solid" borderColor="app.line" p={{ base: '20px', md: '28px' }} textAlign="center">
        <Text fontSize="15px" fontWeight={700} color="app.muted">Từ này có nghĩa là … đúng không?</Text>
        <Flex justify="center" align="center" gap="8px" mt="10px">
          <Text fontSize={{ base: '38px', md: '48px' }} fontWeight={900} color="#7C3AED" data-testid="tf-word">{q.word}</Text>
          <IconButton aria-label="Nghe từ" icon={<FiVolume2 />} borderRadius="full" onClick={() => f.say(q.word)} />
        </Flex>
        <Text fontSize="16px" color="app.muted" mt="6px">nghĩa là</Text>
        <Text fontSize={{ base: '28px', md: '34px' }} fontWeight={800} mt="2px" data-testid="tf-meaning">{q.shown}</Text>
        <Grid templateColumns="1fr 1fr" gap="16px" mt="24px">
          <BigChoice state={st(true)} onClick={() => pick(true)} testId="tf-true" minH="96px" fontSize="26px">✅ ĐÚNG</BigChoice>
          <BigChoice state={st(false)} onClick={() => pick(false)} testId="tf-false" minH="96px" fontSize="26px">❌ SAI</BigChoice>
        </Grid>
        <AnswerBar last={f.last} item={q} settings={settings} onNext={f.next} onSpeak={f.say} />
      </Box>
      </Box>
    </GameShell>
  );
}
