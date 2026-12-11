#ifndef CS101_RING_BUFFER_H
#define CS101_RING_BUFFER_H

#include <stddef.h>
#include <stdbool.h>

typedef struct {
    int *data;
    size_t capacity;
    size_t head;
    size_t tail;
    size_t count;
} RingBuffer;

bool rb_init(RingBuffer *rb, size_t capacity);
bool rb_push(RingBuffer *rb, int value);
bool rb_pop(RingBuffer *rb, int *out_value);
void rb_free(RingBuffer *rb);

#endif /* CS101_RING_BUFFER_H */
