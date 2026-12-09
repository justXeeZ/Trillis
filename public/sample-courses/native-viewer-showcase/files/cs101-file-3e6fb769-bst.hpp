#pragma once
#include <memory>

namespace cs101 {

template <typename Key>
class BinarySearchTree {
public:
    void insert(const Key& key);
    bool contains(const Key& key) const;

private:
    struct Node {
        Key key;
        std::unique_ptr<Node> left;
        std::unique_ptr<Node> right;
        explicit Node(Key k) : key(std::move(k)) {}
    };
    std::unique_ptr<Node> root_;
};

} // namespace cs101
