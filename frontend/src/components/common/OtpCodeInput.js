import React, { useRef } from 'react';

/**
 * Accessible 6-digit OTP input grid with keyboard navigation and clipboard paste support.
 */
const OtpCodeInput = ({ value = '', onChange, disabled = false }) => {
  const inputRefs = useRef([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || '');

  const updateDigit = (index, nextChar) => {
    const clean = nextChar.replace(/\D/g, '');
    if (!clean) {
      const next = digits.map((d, i) => (i === index ? '' : d)).join('');
      onChange(next);
      return;
    }

    if (clean.length > 1) {
      const pasted = clean.slice(0, 6);
      onChange(pasted);
      const focusIdx = Math.min(pasted.length, 5);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const nextArr = [...digits];
    nextArr[index] = clean;
    onChange(nextArr.join(''));
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const text = (e.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, 6);
    if (text) {
      onChange(text);
      const focusIdx = Math.min(text.length, 5);
      inputRefs.current[focusIdx]?.focus();
    }
  };

  return (
    <div className="grid grid-cols-6 gap-1.5 sm:gap-3 w-full max-w-sm mx-auto" onPaste={handlePaste}>
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputRefs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={6}
          disabled={disabled}
          aria-label={`OTP digit ${index + 1}`}
          value={digit}
          onChange={(e) => updateDigit(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onFocus={(e) => e.target.select()}
          className="h-12 sm:h-14 w-full min-w-0 px-0 text-center font-mono text-lg sm:text-2xl font-extrabold rounded-xl bg-[#041221]/90 border border-white/20 text-[#f3c873] focus:outline-none focus:border-[#C68A2B] focus:ring-2 focus:ring-[#C68A2B]/30 transition disabled:opacity-50"
        />
      ))}
    </div>
  );
};

export default OtpCodeInput;
