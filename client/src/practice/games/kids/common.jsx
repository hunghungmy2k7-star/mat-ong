import { useCallback, useEffect, useRef, useState } from 'react';
import { Box, Flex, Text, Button } from '@chakra-ui/react';
import { FiChevronRight, FiVolume2 } from 'react-icons/fi';
import { playSound } from '../../sound';
import { showMeme } from '../../meme';
import { waitMs } from '../../settings';
import { speakWord } from '../../../speech';
import { useAuth } from '../../../auth/AuthContext';

// Dùng chung cho các trò chơi chạm (không gõ chữ) dành cho học sinh nhỏ.

/** Luồng hỏi–đáp từng câu: trả lời → âm thanh + đọc từ + hiện đáp án → chờ vài giây → câu tiếp */
export function useQuestionFlow({ list, settings, onFinish }) {
  const { user } = useAuth();
  const s = user?.settings || {};
  const [idx, setIdx] = useState(0);
  const [last, setLast] = useState(null); // { correct, choice }
  const results = useRef([]);
  const done = useRef(false);
  const item = list[idx];

  const answer = useCallback((correct, choice) => {
    if (last || !item) return;
    results.current.push({ item, correct });
    playSound(correct ? 'correct' : 'wrong', settings);
    showMeme(correct);
    speakWord(item.word, s);
    setLast({ correct, choice });
  }, [last, item, settings, s]);

  const next = useCallback(() => {
    setLast(null);
    if (idx + 1 >= list.length) {
      if (!done.current) { done.current = true; onFinish(results.current); }
    } else setIdx((i) => i + 1);
  }, [idx, list.length, onFinish]);

  useEffect(() => {
    if (!last) return undefined;
    const t = setTimeout(next, waitMs(settings));
    return () => clearTimeout(t);
  }, [last, next, settings]);

  const say = useCallback((w) => speakWord(w, s), [s]);
  const correctCount = results.current.filter((r) => r.correct).length;
  return { idx, item, last, answer, next, results: results.current, correctCount, say };
}

/** Thanh đáp án hiện sau mỗi câu: đúng/sai, từ = nghĩa, nút Tiếp tục + thanh đếm ngược */
export function AnswerBar({ last, item, settings, onNext, onSpeak }) {
  if (!last || !item) return null;
  const ok = last.correct;
  return (
    <Box mt="18px" p="16px" borderRadius="24px" bg={ok ? '#DCFCE7' : '#FEE2E2'} border="3px solid" borderColor={ok ? '#23AC38' : '#EF5350'}
      textAlign="center" data-testid={ok ? 'kid-correct' : 'kid-wrong'}>
      <Text fontSize="26px" fontWeight={900} color={ok ? '#15803D' : '#B91C1C'}>{ok ? '🎉 Giỏi quá!' : '💪 Chưa đúng rồi!'}</Text>
      <Flex justify="center" align="center" gap="8px" mt="6px" wrap="wrap">
        <Button size="sm" borderRadius="full" leftIcon={<FiVolume2 />} onClick={() => onSpeak(item.word)} aria-label={`Nghe ${item.word}`}>Nghe</Button>
        <Text fontSize="22px" fontWeight={800} color="#1A202C">{item.word}</Text>
        <Text fontSize="20px" color="#1A202C">= {item.meaning}</Text>
      </Flex>
      <Box mt="12px" h="6px" borderRadius="full" bg="whiteAlpha.700" overflow="hidden">
        <Box key={item.id} h="100%" bg={ok ? '#23AC38' : '#EF5350'}
          sx={{ animation: `kidWait ${waitMs(settings)}ms linear forwards`, '@keyframes kidWait': { from: { width: '100%' }, to: { width: '0%' } } }} />
      </Box>
      <Button mt="12px" size="lg" borderRadius="full" bg={ok ? '#23AC38' : '#EF5350'} color="white" rightIcon={<FiChevronRight />}
        _hover={{ opacity: 0.9 }} onClick={onNext} data-testid="kid-next">Tiếp tục</Button>
    </Box>
  );
}

/** Nút lớn dễ chạm cho trẻ */
export function BigChoice({ children, state, onClick, testId, ...rest }) {
  const look = {
    idle: { bg: 'app.card', borderColor: '#93C5FD', color: 'app.text', boxShadow: '0 6px 0 0 #93C5FD' },
    right: { bg: '#23AC38', borderColor: '#1F8F31', color: 'white', boxShadow: '0 6px 0 0 #1F8F31' },
    wrong: { bg: '#EF5350', borderColor: '#C53030', color: 'white', boxShadow: '0 6px 0 0 #C53030' },
    dim: { bg: 'app.card', borderColor: '#E2E8F0', color: 'app.muted', boxShadow: '0 6px 0 0 #E2E8F0', opacity: 0.6 },
  }[state || 'idle'];
  return (
    <Box as="button" type="button" onClick={onClick} minH="72px" px="16px" py="12px" borderRadius="22px" border="3px solid"
      fontSize={{ base: '19px', md: '22px' }} fontWeight={800} lineHeight="1.25" transition="transform .1s" textAlign="center"
      _active={{ transform: 'translateY(4px)', boxShadow: 'none' }} data-testid={testId} {...look} {...rest}>
      {children}
    </Box>
  );
}

export function pickOthers(item, pool, field, n = 3) {
  const seen = new Set([String(item[field]).toLowerCase()]);
  const out = [];
  for (const c of [...pool].sort(() => Math.random() - 0.5)) {
    const v = c[field];
    if (v && !seen.has(String(v).toLowerCase())) { seen.add(String(v).toLowerCase()); out.push(c); }
    if (out.length >= n) break;
  }
  return out;
}

export function NotEnough({ need, onExit }) {
  return (
    <Box textAlign="center" bg="app.card" borderRadius="24px" p="28px" mt="20px">
      <Text fontSize="40px">🧩</Text>
      <Text fontWeight={800}>Trò này cần ít nhất {need} từ</Text>
      <Text color="app.muted" fontSize="14px" mt="6px">Hãy chọn thêm bộ từ ở trang Học từ vựng rồi chơi lại nhé.</Text>
      <Button mt="16px" borderRadius="full" onClick={onExit}>Quay lại</Button>
    </Box>
  );
}
