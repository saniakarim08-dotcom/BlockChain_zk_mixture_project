import random
import hashlib

def run_color_blind_protocol(pin: str, rounds: int = 100, cheat: bool = False):
    success_count = 0
    commitment = hashlib.sha256(pin.encode()).hexdigest()
    results = []

    for r in range(rounds):
        challenge = random.randint(0, 1)
        
        if cheat:
            prover_guess = random.randint(0, 1)
            is_correct = (prover_guess == challenge)
        else:
            is_correct = True
            
        if is_correct:
            success_count += 1
            
        results.append({
            "round": r + 1,
            "challenge": challenge,
            "success": is_correct
        })
        
    final_probability = (success_count / rounds) * 100
    return {
        "results": results[:20],
        "success_rate": final_probability
    }