#include "ring_buffer.h"
#include <stdlib.h>

bool rb_init(RingBuffer *rb, size_t capacity) {
    rb->data = (int *)malloc(capacity * sizeof(int));
    if (!rb->data) return false;
    rb->capacity = capacity;
    rb->head = rb->tail = rb->count = 0;
    return true;
}

bool rb_push(RingBuffer *rb, int value) {
    if (rb->count == rb->capacity) return false;
    rb->data[rb->tail] = value;
    rb->tail = (rb->tail + 1) % rb->capacity;
    rb->count++;
    return true;
}

bool rb_pop(RingBuffer *rb, int *out_value) {
    if (rb->count == 0) return false;
    *out_value = rb->data[rb->head];
    rb->head = (rb->head + 1) % rb->capacity;
    rb->count--;
    return true;
}

void rb_free(RingBuffer *rb) {
    free(rb->data);
    rb->data = NULL;
}
