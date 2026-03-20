import { useEffect, useState, useRef } from "react";

export function AppBootSplash({ onComplete }: { onComplete: () => void }) {
  const [sparks, setSparks] = useState<any[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [accelerateOut, setAccelerateOut] = useState(false);

  useEffect(() => {
    let sparkId = 0;
    const interval = setInterval(() => {
      if (accelerateOut) return;
      if (!textRef.current) return;
      
      const textRect = textRef.current.getBoundingClientRect();
      const startX = Math.random() * textRect.width;
      const startY = Math.random() * textRect.height;

      const angle = Math.random() * Math.PI * 2;
      const distance = 50 + Math.random() * 100;
      const tx = Math.cos(angle) * distance;
      const ty = Math.sin(angle) * distance;
      const duration = 0.4 + Math.random() * 0.6;

      const newSpark = {
        id: sparkId++,
        left: startX,
        top: startY,
        tx,
        ty,
        duration,
      };

      setSparks((prev) => [...prev, newSpark]);

      setTimeout(() => {
        setSparks((prev) => prev.filter((s) => s.id !== newSpark.id));
      }, duration * 1000);
    }, 100);

    return () => clearInterval(interval);
  }, [accelerateOut]);

  useEffect(() => {
    const timer1 = setTimeout(() => {
      setAccelerateOut(true);
      const timer2 = setTimeout(() => {
        onComplete();
      }, 600); // Wait for accelerate out animation
      return () => clearTimeout(timer2);
    }, 1500);

    return () => clearTimeout(timer1);
  }, [onComplete]);

  return (
    <div
      ref={containerRef}
      className={`fixed inset-0 z-[9999] flex items-center justify-center bg-black transition-opacity duration-500`}
    >
      <div
        className={`relative flex items-center gap-4 mt-6 text-5xl sm:text-6xl font-display font-extrabold text-white leading-tight ${
          accelerateOut ? "accelerate-out" : ""
        }`}
      >
        <div className="flex items-center">
          <span ref={textRef} className="relative text-crimson animate-pulse-crimson">
            Kinetic
            {sparks.map((spark) => (
              <div
                key={spark.id}
                className="absolute w-1 h-1 bg-white rounded-full pointer-events-none"
                style={{
                  left: `${spark.left}px`,
                  top: `${spark.top}px`,
                  boxShadow: "0 0 8px #DB0011, 0 0 15px #DB0011",
                  animation: `spark-shoot ${spark.duration}s ease-out forwards`,
                  // @ts-ignore
                  "--tx": `${spark.tx}px`,
                  "--ty": `${spark.ty}px`,
                  "--duration": `${spark.duration}s`,
                }}
              />
            ))}
          </span>
          <span className="text-white">AI</span>
        </div>
        <span className="inline-block text-crimson animate-move-front font-sans tracking-[0.2em] font-bold">
          &gt;&gt;
        </span>
      </div>

      <style>{`
        @keyframes spark-shoot {
          0% { transform: translate(0, 0) scale(1); opacity: 1; }
          100% { transform: translate(var(--tx), var(--ty)) scale(0); opacity: 0; }
        }
        .animate-pulse-crimson {
          animation: energy-pulse 1.5s infinite alternate, slight-jitter 0.1s infinite;
        }
        @keyframes energy-pulse {
          0% { text-shadow: 0 0 5px #DB0011, 0 0 10px #DB0011, 0 0 20px #DB0011; }
          100% { text-shadow: 0 0 10px #DB0011, 0 0 20px #DB0011, 0 0 40px #DB0011, 0 0 60px #ff3344; }
        }
        @keyframes slight-jitter {
          0% { transform: translate(0, 0); }
          25% { transform: translate(1px, -1px); }
          50% { transform: translate(-1px, 1px); }
          75% { transform: translate(-1px, -1px); }
          100% { transform: translate(1px, 1px); }
        }
        .animate-move-front {
          animation: move-front 0.8s infinite ease-in-out alternate;
        }
        @keyframes move-front {
          0% { transform: translateX(0); opacity: 0.5; }
          100% { transform: translateX(15px); opacity: 1; text-shadow: 0 0 15px #DB0011; }
        }
        .accelerate-out {
          animation: fly-away 0.6s cubic-bezier(0.5, 0, 1, 1) forwards;
        }
        @keyframes fly-away {
          0% { transform: translateX(0) skewX(0); opacity: 1; }
          40% { transform: translateX(-20px) skewX(5deg); opacity: 1; } 
          100% { transform: translateX(150vw) skewX(-20deg); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
