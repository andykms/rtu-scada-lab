import { IQueueList } from "../../../types/message-queue/queue-list.type";

export class QueueNode<T> {
  next: QueueNode<T> | null = null;
  prev: QueueNode<T> | null = null;
  constructor(public data: T) {}
  destroyEdges() {
    this.next = null;
    this.prev = null;
  }

  destroyNextEdge() {
    this.next= null;
  }

  destroyPrevEdge() {
    this.prev = null;
  }
}

export class QueueList<T> implements IQueueList<T> {
  head: QueueNode<T> | null = null;
  tail: QueueNode<T> | null = null;

  push(data: T) {
    const newNode = new QueueNode(data);
    if(!this.head && !this.tail) {
      this.head = newNode;
      this.tail = newNode;
    } else if(this.tail) {
      this.tail.next = newNode;
      newNode.prev = this.tail;
      this.tail = newNode;
    }
  }

  pop() {
    if(this.head) {
      const deletedNode = this.head;
      const newHead = this.head.next;
      if(newHead) {
        newHead.destroyPrevEdge();
      } else {
        this.tail = null;
      }
      this.head = newHead;
      deletedNode.destroyEdges();
      return deletedNode.data;
    } else {
      return null
    }
  }
}
