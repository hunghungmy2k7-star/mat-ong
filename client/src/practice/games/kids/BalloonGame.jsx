import { useMemo } from 'react';
import { Box, Flex, Text, IconButton } from '@chakra-ui/react';
import { FiVolume2 } from 'react-icons/fi';
import GameShell from '../../GameShell';
import { REWARD, shuffle } from '../../utils';
import { useQuestionFlow, AnswerBar, pickOthers } from './common';

const COLORS = ['#F87171', '#60A5FA', '#FBBF24', '#34D399', '#A78BFA', '#F472B6'];
const RISE_S = 9; // giây để bóng bay hết màn hình

/** Bắn bóng bay: bóng mang từ tiếng Anh bay lên, chạm vào quả bóng có nghĩa đúng trước khi nó bay mất */
export default function BalloonGame({ items, pool = [], settings, onFinish, onExit, onRestart }) {
  const list = useMemo(() => shuffle(items).map((it) => {
    const opts = shuffle([it, ...pickOthers(it, [...items, ...pool], 'word', 3)]);
    return {
      ...it,
      balloons: opts.map((o, k) => ({
        o, left: 4 + k * (92 / opts.length) + Math.random() * 4, delay: Math.random() * 1.2,
        dur: RISE_S + Math.random() * 2, color: COLORS[(k + it.id) % COLORS.length],
      })),
    };
  }), [items, pool]);
  const f = useQuestionFlow({ list, settings, onFinish });
  const q = f.item;
  if (!q) return null;

  return (
    <GameShell coins={f.correctCount * REWARD.balloon} current={f.results.length} total={list.length} label={`🎈 ${Math.min(f.idx + 1, list.length)} / ${list.length}`}
      answered={f.results.length} onRestart={onRestart} onExit={onExit} onEnd={() => onFinish(f.results)} maxW="700px">
      <Box maxW="720px" mx="auto">
      <Flex bg="app.card" borderRadius="20px" border="3px solid" borderColor="app.line" px="16px" py="12px" align="center" justify="center" gap="10px" wrap="wrap">
        <Text fontSize="15px" color="app.muted" fontWeight={700}>Chạm quả bóng có nghĩa:</Text>
        <Text fontSize={{ base: '22px', md: '26px' }} fontWeight={900} data-testid="bl-meaning">{q.meaning}</Text>
      </Flex>
      <Box key={q.id} position="relative" mt="12px" h={{ base: '430px', md: '480px' }} borderRadius="28px" overflow="hidden"
        bgGradient="linear(to-b, #BAE6FD, #E0F2FE 70%, #DCFCE7)" border="3px solid #1A202C"
        sx={{ '@keyframes blRise': { from: { transform: 'translateY(0)' }, to: { transform: 'translateY(calc(-100% - 560px))' } },
          '@keyframes blPop': { to: { transform: 'scale(1.6)', opacity: 0 } } }}>
        <Text position="absolute" top="18px" left="8%" fontSize="40px" opacity={0.8}>☁️</Text>
        <Text position="absolute" top="60px" right="10%" fontSize="34px" opacity={0.7}>☁️</Text>
        {q.balloons.map((b) => {
          const right = b.o.id === q.id;
          const picked = f.last?.choice === b.o.id;
          return (
            <Box key={b.o.id} position="absolute" top="100%" left={`${b.left}%`} w={{ base: '22%', md: '21%' }}
              style={{ animation: `blRise ${b.dur}s linear ${b.delay}s forwards`, animationPlayState: f.last ? 'paused' : 'running' }}
              onAnimationEnd={(e) => { if (e.animationName === 'blRise' && right && !f.last) f.answer(false, 'escaped'); }}>
              <Box as="button" type="button" w="100%" onClick={() => f.answer(right, b.o.id)} disabled={Boolean(f.last)}
                data-testid={right ? 'bl-right' : 'bl-opt'} aria-label={b.o.word}
                style={picked && right ? { animation: 'blPop .35s ease-out forwards' } : undefined}>
                <Flex mx="auto" w="100%" maxW="130px" h={{ base: '96px', md: '116px' }} borderRadius="50% 50% 48% 48%" align="center" justify="center"
                  bg={f.last ? (right ? '#23AC38' : picked ? '#9CA3AF' : b.color) : b.color} color="white" px="6px"
                  boxShadow="inset -10px -12px 0 rgba(0,0,0,0.12)" border="3px solid rgba(0,0,0,0.15)">
                  <Text fontSize={{ base: '15px', md: '18px' }} fontWeight={900} lineHeight="1.1" textShadow="0 1px 2px rgba(0,0,0,.35)" wordBreak="break-word">{b.o.word}</Text>
                </Flex>
                <Box mx="auto" w="2px" h="44px" bg="#64748B" />
              </Box>
            </Box>
          );
        })}
        <IconButton aria-label="Nghe nghĩa đúng" icon={<FiVolume2 />} position="absolute" bottom="12px" right="12px" borderRadius="full"
          onClick={() => f.say(q.word)} title="Nghe từ đúng" />
      </Box>
      {f.last?.choice === 'escaped' && <Text textAlign="center" mt="8px" fontWeight={800} color="#EF5350">Ôi, quả bóng đúng đã bay mất!</Text>}
      <AnswerBar last={f.last} item={q} settings={settings} onNext={f.next} onSpeak={f.say} />
      </Box>
    </GameShell>
  );
}
