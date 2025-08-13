import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";

export function TypingGame({
  roomId,
  playerId,
  onFinish,
}: {
    roomId:string;
    playerId:string;
    onFinish: () => void;
}) {
    const roomIdObj = roomId as Id<"rooms">;
    const playerIdObj = playerId as Id<"players">;

    const room = useQuery(
        api.functions.getRoom,
        roomId ? { roomId: roomIdObj } : "skip"
    );
    const progress = useQuery(
        api.functions.getProgress,
        roomId ? { roomId: roomIdObj } : "skip"
    );
    const submitWord = useMutation(api.functions.submitWord);
    const finishGame = useMutation(api.functions.finishGame);

    const [input, setInput] = useState("");
    const [words, setWords] = useState<string[]>([]);

    const DIFFICULTY_TIMES: Record<string, number> = {
        Easy: 60,
        Medium: 180,
        Hard: 300,
    };

    const [timeLeft, setTimeLeft] = useState<number | null>(null);
    const [finished, setFinished] = useState(false);

    useEffect(() => {
        if (room?.sentence) {
            setWords(room.sentence.split(" "));
        }
    }, [room?.sentence]);
    
        const player = progress?.find((p) => p._id === playerIdObj);
        const totalwords = words.length;
        const playerProgress = player?.progress ?? 0;

        useEffect (() => {
            if (room?.started && room?.difficulty && timeLeft === null) {
             setTimeLeft(DIFFICULTY_TIMES[room.difficulty]);
            }
        },[room?.started, room?.difficulty, timeLeft]);

        useEffect(() => {
            if (timeLeft === null || finished) return;
            if (timeLeft <= 0) {
                setFinished(true);
                finishGame({ roomId: roomIdObj });
                return;
            }
            const interval = setInterval(() => {
                if (timeLeft !== null) {
                    setTimeLeft((t) => (t !== null ? t - 1 : null));
                }
            }, 1000);
            return () => clearInterval(interval);
        }, [timeLeft, finished, finishGame, roomIdObj]);

            useEffect(() => {
                if (finished || !room?.started) return;
                const allPlayersFinished = progress?.every(
                    (p) => p.progress === totalwords
            );
            if (allPlayersFinished) {
                setFinished(true);
                finishGame({ roomId: roomIdObj });
            }
                }, [finished, room?.started, progress, totalwords, finishGame, roomIdObj]);
            const handleInput = (e: React.ChangeEvent <HTMLInputElement>) =>
                setInput(e.target.value);
            const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
                if ((e.key === " " || e.key === "Enter") && input.trim() !== "") {
                    const currentWord = words[playerProgress];
                    if (input.trim() === currentWord) {
                        submitWord({ playerId: playerIdObj });
                        setInput("");
                    }
                }
            };

            const sortedProgress = [...(progress ?? [])].sort((a, b) => {
                const aDone = a.finishGame !== undefined;
                const bDone = b.finishGame !== undefined;
                if (aDone && bDone) {
                    return (a.finishGame ?? 0) - (b.finishGame ?? 0);
                }
                if (aDone !== bDone) {
                    return aDone ? -1 : 1;
                }
                return b.progress - a.progress;
            });
            const winner = sortedProgress[0];
            return (
                <div>
                    <div style={{ marginTop: "1em" }}>
                        <b>الجملة:</b>{" "}
                        {words.map((word, idx) => {
                            let color = "black";
                            if (idx < playerProgress) color = "green";
                            else if (idx === playerProgress) color = "yellow";
                            return (
                                <span key={idx} style={{ color, fontWeight: idx === playerProgress ? "bold" : undefined, marginRight: 4 }}>
                                    {word}{" "}
                                </span>
                            );
                        })}
                    </div>
                    <input
                        autoFocus
                        value={input}
                        onChange={handleInput}
                        onKeyDown={handleKeyDown}
                        style={{ direction: "rtl", textAlign: "right" }}
                        disabled={playerProgress >= totalwords || finished}
                    />
                    <div>
                        <b>تقدمك:</b> {playerProgress} / {totalwords}  
                    </div>
                        <div>
                            <b>الوقت المتبقي:</b> {" "}
                            {timeLeft !==null
                            ? timeLeft
                            :DIFFICULTY_TIMES[room?.difficulty ?? "Easy"]}{" "}
                            
                        </div>
                    <div>
                        <b>لوحة الصدارة:</b>
                        <ul>
                            {sortedProgress.map((p, index)=>(
                                <li
                                    key={p._id as string}
                                    style={{
                                        fontWeight:
                                            index === 0 || p.progress === totalwords ? "bold" : undefined,
                                        color:
                                            index === 0
                                                ? "gold"
                                                : p.progress === totalwords
                                                ? "green"
                                                : undefined
                                    }}
                                >
                                    #{index + 1} {p.name}
                                    {p.IsHost ? " (المضيف)" : ""}
                                    {index === 0 && p.progress === totalwords ? " (الفائز)" : ""}
                                    {p.progress === totalwords && index !== 0 ? " (انتهي)" : ""}
                                </li>
                            ))}
                        </ul>
                        {finished &&(
                            <div>
                                {winner && (
                                    <div>
                                        <b>{winner.name} فاز!</b>
                                    </div>
                                )}
                                <div>انتهت اللعبة.</div>
                                {player?.IsHost && <button onClick={onFinish}>اعادة اللعبة</button>}
                            </div>
                        )}
                    </div>
                </div>
            );
        }