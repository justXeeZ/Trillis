package cs101

// QuickSort sorts a slice of integers in-place using Lomuto partitioning.
func QuickSort(arr []int) {
	if len(arr) <= 1 {
		return
	}
	pivotIdx := partition(arr)
	QuickSort(arr[:pivotIdx])
	QuickSort(arr[pivotIdx+1:])
}

func partition(arr []int) int {
	pivot := arr[len(arr)-1]
	i := 0
	for j := 0; j < len(arr)-1; j++ {
		if arr[j] <= pivot {
			arr[i], arr[j] = arr[j], arr[i]
			i++
		}
	}
	arr[i], arr[len(arr)-1] = arr[len(arr)-1], arr[i]
	return i
}
