<template>
  <div v-if="preview || loading" :class="styles.modalOverlay">
    <div
      :class="styles.modalContent"
      role="dialog"
      aria-modal="true"
      aria-labelledby="clearsign-modal-title"
      :aria-busy="loading ? 'true' : undefined"
      ref="modalRef"
      tabindex="-1"
    >
      <div :class="styles.modalHeader">
        <h2 id="clearsign-modal-title">Transaction Preview</h2>
      </div>

      <div v-if="!preview && loading" :class="styles.modalBody">
        <p role="status">Decoding and simulating the transaction…</p>
      </div>

      <div v-else-if="preview" :class="styles.modalBody">
        <div :class="[styles.riskBanner, riskInfo.className]">
          {{ riskInfo.text }}
        </div>

        <div v-if="preview.summary && preview.summary.length > 0" :class="styles.section">
          <h3 :class="styles.sectionTitle">Summary</h3>
          <p v-for="(line, i) in preview.summary" :key="i" :class="styles.summaryLine">{{ line }}</p>
        </div>

        <div v-if="preview.warnings && preview.warnings.length > 0" :class="styles.section">
          <h3 :class="styles.sectionTitle">Warnings</h3>
          <ul :class="styles.warningList">
            <li v-for="(warning, i) in preview.warnings" :key="i" :class="styles.warningItem">
              <strong>{{ warning.severity.toUpperCase() }}:</strong> {{ warning.message }}
              <span v-if="warning.path"> (at {{ warning.path }})</span>
            </li>
          </ul>
        </div>

        <div v-if="preview.auth && preview.auth.length > 0" :class="styles.section">
          <h3 :class="styles.sectionTitle">Authorizations</h3>
          <AuthNodeComponent v-for="(node, i) in preview.auth" :key="i" :node="node.root" />
        </div>

        <div v-if="preview.raw?.xdr" :class="styles.section">
          <h3 :class="styles.sectionTitle">Raw XDR</h3>
          <button type="button" @click="xdrExpanded = !xdrExpanded" :class="styles.toggleBtn">
            {{ xdrExpanded ? 'Hide Raw XDR' : 'Show Raw XDR' }}
          </button>
          <pre v-if="xdrExpanded" :class="styles.xdrCode">{{ preview.raw.xdr }}</pre>
        </div>
      </div>

      <div :class="styles.modalFooter">
        <div v-if="preview && isReview" :class="styles.checkboxWrapper">
          <input type="checkbox" id="clearsign-ack" v-model="reviewed" />
          <label for="clearsign-ack">I have reviewed the warnings and accept the risks.</label>
        </div>
        <div :class="styles.buttonGroup">
          <button type="button" @click="handleReject" :class="styles.btnReject">Reject</button>
          <button
            v-if="preview && !isBlocked"
            type="button"
            @click="handleApprove"
            :disabled="isReview && !reviewed"
            :class="styles.btnApprove"
          >
            Approve
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import type { ClearSignPreview } from '@clearsign/core';
import styles from './styles.module.css';
import AuthNodeComponent from './AuthNode.vue';

const props = withDefaults(
  defineProps<{
    preview: ClearSignPreview | null;
    loading?: boolean;
  }>(),
  {
    loading: false,
  },
);

const emit = defineEmits<{
  (e: 'approve'): void;
  (e: 'reject'): void;
}>();

const reviewed = ref(false);
const xdrExpanded = ref(false);
const modalRef = ref<HTMLElement | null>(null);
const triggerRef = ref<HTMLElement | null>(null);

const isBlocked = computed(() => {
  if (!props.preview) return true;
  return (
    props.preview.risk === 'blocked' ||
    (props.preview.warnings || []).some((w) => w.severity === 'blocked')
  );
});

const isReview = computed(() => {
  if (!props.preview || isBlocked.value) return false;
  return (
    props.preview.risk === 'review' ||
    (props.preview.warnings || []).some((w) => w.severity === 'review')
  );
});

const riskInfo = computed(() => {
  if (!props.preview) return { text: '', className: '' };
  if (isBlocked.value) return { text: 'Signing blocked', className: styles.riskBlocked };
  if (isReview.value) return { text: 'Review carefully', className: styles.riskReview };
  if (props.preview.risk === 'ok') return { text: 'Decoded and verified', className: styles.riskOk };
  return { text: 'Unknown risk', className: styles.riskBlocked };
});

const handleApprove = () => {
  if (!props.preview || isBlocked.value) return;
  if (isReview.value && !reviewed.value) return;
  emit('approve');
};

const handleReject = () => {
  emit('reject');
};

watch(
  () => props.preview,
  (newVal) => {
    reviewed.value = false;
    if (newVal) {
      triggerRef.value = document.activeElement as HTMLElement;
      setTimeout(() => {
        if (modalRef.value) {
          modalRef.value.focus();
        }
      }, 0);
    }
  },
);

const handleKeyDown = (e: KeyboardEvent) => {
  if (!props.preview && !props.loading) return;
  if (e.key === 'Escape') handleReject();

  if (e.key === 'Tab' && modalRef.value) {
    const focusable = modalRef.value.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    if (focusable.length === 0) return;
    const first = focusable[0] as HTMLElement;
    const last = focusable[focusable.length - 1] as HTMLElement;
    if (e.shiftKey) {
      if (document.activeElement === first) {
        last.focus();
        e.preventDefault();
      }
    } else {
      if (document.activeElement === last) {
        first.focus();
        e.preventDefault();
      }
    }
  }
};

onMounted(() => {
  document.addEventListener('keydown', handleKeyDown);
});

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeyDown);
  if (triggerRef.value) {
    triggerRef.value.focus();
  }
});
</script>
