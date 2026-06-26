import hashlib

def sha256(data: str) -> str:
    return hashlib.sha256(data.encode('utf-8')).hexdigest()

class MerkleTree:
    def __init__(self, leaves=None):
        self.leaves = [sha256(str(x)) for x in leaves] if leaves else [sha256(str(i)) for i in range(10)]
        while (len(self.leaves) & (len(self.leaves) - 1)) != 0 or len(self.leaves) == 0:
            self.leaves.append(sha256("dummy_leaf"))
        self.tree = [self.leaves]
        self.build_tree()

    def build_tree(self):
        while len(self.tree[-1]) > 1:
            current_level = self.tree[-1]
            next_level = []
            for i in range(0, len(current_level), 2):
                combined = current_level[i] + current_level[i+1]
                next_level.append(sha256(combined))
            self.tree.append(next_level)

    def get_root(self):
        return self.tree[-1][0]

    def generate_proof(self, leaf_index):
        proof = []
        current_index = leaf_index
        for level in self.tree[:-1]:
            if current_index % 2 == 0:
                sibling_index = current_index + 1
                is_left = False
            else:
                sibling_index = current_index - 1
                is_left = True
            
            proof.append({
                "hash": level[sibling_index],
                "isLeft": is_left
            })
            current_index //= 2
        return proof

def verify_proof(leaf_hash, proof, root):
    current_hash = leaf_hash
    for p in proof:
        if p["isLeft"]:
            combined = p["hash"] + current_hash
        else:
            combined = current_hash + p["hash"]
        current_hash = sha256(combined)
    return current_hash == root