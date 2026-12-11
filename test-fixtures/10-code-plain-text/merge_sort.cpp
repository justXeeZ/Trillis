#include <algorithm>
#include <iostream>
#include <vector>

namespace cs101 {

void merge_sort(std::vector<int>& arr, size_t left, size_t right) {
    if (right - left <= 1) return;
    size_t mid = left + (right - left) / 2;
    merge_sort(arr, left, mid);
    merge_sort(arr, mid, right);
    std::inplace_merge(arr.begin() + left, arr.begin() + mid, arr.begin() + right);
}

} // namespace cs101

int main() {
    std::vector<int> data{42, 17, 8, 99, 23, 4};
    cs101::merge_sort(data, 0, data.size());
    for (int x : data) std::cout << x << ' ';
    std::cout << '\n';
    return 0;
}
