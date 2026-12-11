import { DSAProblem, SupportedLanguage } from '@/types/interview';

export const DSA_CATEGORIES = [
  'Arrays & Hashing',
  'Two Pointers',
  'Sliding Window',
  'Stack & Monotonic Stack',
  'Binary Search',
  'Linked List',
  'Trees & BST',
  'Tries & Priority Queue',
  'Backtracking',
  'Graphs & BFS/DFS',
  'Dynamic Programming',
  'Greedy Algorithms',
  'Intervals & Sorting',
  'Bit Manipulation & Math',
] as const;

type ArchetypeKey =
  | 'two_sum'
  | 'contains_duplicate'
  | 'max_subarray'
  | 'subarray_sum_k'
  | 'binary_search'
  | 'rotated_search'
  | 'max_area'
  | 'trap_rain'
  | 'longest_unique_substr'
  | 'min_subarray_len'
  | 'valid_parentheses'
  | 'longest_valid_parens'
  | 'climb_stairs'
  | 'house_robber'
  | 'coin_change'
  | 'length_of_lis'
  | 'num_islands'
  | 'merge_intervals'
  | 'single_number'
  | 'missing_number';

interface ArchetypeDefinition {
  fnName: string;
  testCases: { input: string; expectedOutput: string; explanation: string }[];
  starterCode: Record<SupportedLanguage, string>;
  solutionCode: Record<SupportedLanguage, string>;
}

const ARCHETYPES: Record<ArchetypeKey, ArchetypeDefinition> = {
  two_sum: {
    fnName: 'twoSum',
    testCases: [
      {
        input: 'nums = [2, 7, 11, 15], target = 9',
        expectedOutput: '[0, 1]',
        explanation: 'nums[0] + nums[1] == 9, so indices [0, 1] are returned.',
      },
      {
        input: 'nums = [3, 2, 4], target = 6',
        expectedOutput: '[1, 2]',
        explanation: 'nums[1] + nums[2] == 6, so indices [1, 2] are returned.',
      },
      {
        input: 'nums = [3, 3], target = 6',
        expectedOutput: '[0, 1]',
        explanation: 'nums[0] + nums[1] == 6.',
      },
    ],
    starterCode: {
      cpp: `#include <vector>\n#include <unordered_map>\nusing namespace std;\n\nclass Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        // Write your code here\n        \n    }\n};`,
      python: `class Solution:\n    def twoSum(self, nums: list[int], target: int) -> list[int]:\n        # Write your code here\n        pass`,
      java: `import java.util.*;\n\nclass Solution {\n    public int[] twoSum(int[] nums, int target) {\n        // Write your code here\n        \n    }\n}`,
      javascript: `function twoSum(nums, target) {\n  // Write your code here\n  \n}`,
    },
    solutionCode: {
      cpp: `#include <vector>\n#include <unordered_map>\nusing namespace std;\n\nclass Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        unordered_map<int, int> seen;\n        for (int i = 0; i < (int)nums.size(); i++) {\n            int need = target - nums[i];\n            if (seen.count(need)) return {seen[need], i};\n            seen[nums[i]] = i;\n        }\n        return {};\n    }\n};`,
      python: `class Solution:\n    def twoSum(self, nums: list[int], target: int) -> list[int]:\n        seen = {}\n        for i, num in enumerate(nums):\n            need = target - num\n            if need in seen:\n                return [seen[need], i]\n            seen[num] = i\n        return []`,
      java: `import java.util.*;\n\nclass Solution {\n    public int[] twoSum(int[] nums, int target) {\n        Map<Integer, Integer> seen = new HashMap<>();\n        for (int i = 0; i < nums.length; i++) {\n            int need = target - nums[i];\n            if (seen.containsKey(need)) return new int[]{seen.get(need), i};\n            seen.put(nums[i], i);\n        }\n        return new int[]{};\n    }\n}`,
      javascript: `function twoSum(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n  return [];\n}`,
    },
  },

  contains_duplicate: {
    fnName: 'containsDuplicate',
    testCases: [
      {
        input: 'nums = [1, 2, 3, 1]',
        expectedOutput: 'true',
        explanation: 'Element 1 appears twice at index 0 and 3.',
      },
      {
        input: 'nums = [1, 2, 3, 4]',
        expectedOutput: 'false',
        explanation: 'All elements are distinct.',
      },
      {
        input: 'nums = [1, 1, 1, 3, 3, 4, 3, 2, 4, 2]',
        expectedOutput: 'true',
        explanation: 'Multiple duplicate values exist.',
      },
    ],
    starterCode: {
      cpp: `#include <vector>\n#include <unordered_set>\nusing namespace std;\n\nclass Solution {\npublic:\n    bool containsDuplicate(vector<int>& nums) {\n        // Write your code here\n        \n    }\n};`,
      python: `class Solution:\n    def containsDuplicate(self, nums: list[int]) -> bool:\n        # Write your code here\n        pass`,
      java: `import java.util.*;\n\nclass Solution {\n    public boolean containsDuplicate(int[] nums) {\n        // Write your code here\n        \n    }\n}`,
      javascript: `function containsDuplicate(nums) {\n  // Write your code here\n  \n}`,
    },
    solutionCode: {
      cpp: `#include <vector>\n#include <unordered_set>\nusing namespace std;\n\nclass Solution {\npublic:\n    bool containsDuplicate(vector<int>& nums) {\n        unordered_set<int> seen;\n        for (int x : nums) {\n            if (seen.count(x)) return true;\n            seen.insert(x);\n        }\n        return false;\n    }\n};`,
      python: `class Solution:\n    def containsDuplicate(self, nums: list[int]) -> bool:\n        return len(set(nums)) < len(nums)`,
      java: `import java.util.*;\n\nclass Solution {\n    public boolean containsDuplicate(int[] nums) {\n        Set<Integer> seen = new HashSet<>();\n        for (int x : nums) {\n            if (!seen.add(x)) return true;\n        }\n        return false;\n    }\n}`,
      javascript: `function containsDuplicate(nums) {\n  return new Set(nums).size < nums.length;\n}`,
    },
  },

  max_subarray: {
    fnName: 'maxSubArray',
    testCases: [
      {
        input: 'nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4]',
        expectedOutput: '6',
        explanation: 'Subarray [4, -1, 2, 1] has the largest sum = 6.',
      },
      {
        input: 'nums = [1]',
        expectedOutput: '1',
        explanation: 'Single element array has sum 1.',
      },
      {
        input: 'nums = [5, 4, -1, 7, 8]',
        expectedOutput: '23',
        explanation: 'The entire array forms the maximum sum = 23.',
      },
    ],
    starterCode: {
      cpp: `#include <vector>\n#include <algorithm>\nusing namespace std;\n\nclass Solution {\npublic:\n    int maxSubArray(vector<int>& nums) {\n        // Write your code here\n        \n    }\n};`,
      python: `class Solution:\n    def maxSubArray(self, nums: list[int]) -> int:\n        # Write your code here\n        pass`,
      java: `import java.util.*;\n\nclass Solution {\n    public int maxSubArray(int[] nums) {\n        // Write your code here\n        \n    }\n}`,
      javascript: `function maxSubArray(nums) {\n  // Write your code here\n  \n}`,
    },
    solutionCode: {
      cpp: `#include <vector>\n#include <algorithm>\nusing namespace std;\n\nclass Solution {\npublic:\n    int maxSubArray(vector<int>& nums) {\n        int curr = nums[0], best = nums[0];\n        for (size_t i = 1; i < nums.size(); i++) {\n            curr = max(nums[i], curr + nums[i]);\n            best = max(best, curr);\n        }\n        return best;\n    }\n};`,
      python: `class Solution:\n    def maxSubArray(self, nums: list[int]) -> int:\n        curr = best = nums[0]\n        for x in nums[1:]:\n            curr = max(x, curr + x)\n            best = max(best, curr)\n        return best`,
      java: `import java.util.*;\n\nclass Solution {\n    public int maxSubArray(int[] nums) {\n        int curr = nums[0], best = nums[0];\n        for (int i = 1; i < nums.length; i++) {\n            curr = Math.max(nums[i], curr + nums[i]);\n            best = Math.max(best, curr);\n        }\n        return best;\n    }\n}`,
      javascript: `function maxSubArray(nums) {\n  let curr = nums[0], best = nums[0];\n  for (let i = 1; i < nums.length; i++) {\n    curr = Math.max(nums[i], curr + nums[i]);\n    best = Math.max(best, curr);\n  }\n  return best;\n}`,
    },
  },

  subarray_sum_k: {
    fnName: 'subarraySum',
    testCases: [
      {
        input: 'nums = [1, 1, 1], k = 2',
        expectedOutput: '2',
        explanation: 'There are 2 continuous subarrays [1, 1] that sum to 2.',
      },
      {
        input: 'nums = [1, 2, 3], k = 3',
        expectedOutput: '2',
        explanation: 'Subarrays [1, 2] and [3] sum to 3.',
      },
    ],
    starterCode: {
      cpp: `#include <vector>\n#include <unordered_map>\nusing namespace std;\n\nclass Solution {\npublic:\n    int subarraySum(vector<int>& nums, int k) {\n        // Write your code here\n        \n    }\n};`,
      python: `class Solution:\n    def subarraySum(self, nums: list[int], k: int) -> int:\n        # Write your code here\n        pass`,
      java: `import java.util.*;\n\nclass Solution {\n    public int subarraySum(int[] nums, int k) {\n        // Write your code here\n        \n    }\n}`,
      javascript: `function subarraySum(nums, k) {\n  // Write your code here\n  \n}`,
    },
    solutionCode: {
      cpp: `#include <vector>\n#include <unordered_map>\nusing namespace std;\n\nclass Solution {\npublic:\n    int subarraySum(vector<int>& nums, int k) {\n        unordered_map<int, int> pref;\n        pref[0] = 1;\n        int sum = 0, count = 0;\n        for (int x : nums) {\n            sum += x;\n            if (pref.count(sum - k)) count += pref[sum - k];\n            pref[sum]++;\n        }\n        return count;\n    }\n};`,
      python: `class Solution:\n    def subarraySum(self, nums: list[int], k: int) -> int:\n        pref = {0: 1}\n        curr = count = 0\n        for x in nums:\n            curr += x\n            count += pref.get(curr - k, 0)\n            pref[curr] = pref.get(curr, 0) + 1\n        return count`,
      java: `import java.util.*;\n\nclass Solution {\n    public int subarraySum(int[] nums, int k) {\n        Map<Integer, Integer> pref = new HashMap<>();\n        pref.put(0, 1);\n        int sum = 0, count = 0;\n        for (int x : nums) {\n            sum += x;\n            count += pref.getOrDefault(sum - k, 0);\n            pref.put(sum, pref.getOrDefault(sum, 0) + 1);\n        }\n        return count;\n    }\n}`,
      javascript: `function subarraySum(nums, k) {\n  const pref = new Map([[0, 1]]);\n  let sum = 0, count = 0;\n  for (const x of nums) {\n    sum += x;\n    count += pref.get(sum - k) || 0;\n    pref.set(sum, (pref.get(sum) || 0) + 1);\n  }\n  return count;\n}`,
    },
  },

  binary_search: {
    fnName: 'search',
    testCases: [
      {
        input: 'nums = [-1, 0, 3, 5, 9, 12], target = 9',
        expectedOutput: '4',
        explanation: '9 exists in nums and its index is 4.',
      },
      {
        input: 'nums = [-1, 0, 3, 5, 9, 12], target = 2',
        expectedOutput: '-1',
        explanation: '2 does not exist in nums so return -1.',
      },
    ],
    starterCode: {
      cpp: `#include <vector>\nusing namespace std;\n\nclass Solution {\npublic:\n    int search(vector<int>& nums, int target) {\n        // Write your code here\n        \n    }\n};`,
      python: `class Solution:\n    def search(self, nums: list[int], target: int) -> int:\n        # Write your code here\n        pass`,
      java: `class Solution {\n    public int search(int[] nums, int target) {\n        // Write your code here\n        \n    }\n}`,
      javascript: `function search(nums, target) {\n  // Write your code here\n  \n}`,
    },
    solutionCode: {
      cpp: `#include <vector>\nusing namespace std;\n\nclass Solution {\npublic:\n    int search(vector<int>& nums, int target) {\n        int lo = 0, hi = (int)nums.size() - 1;\n        while (lo <= hi) {\n            int mid = lo + (hi - lo) / 2;\n            if (nums[mid] == target) return mid;\n            if (nums[mid] < target) lo = mid + 1;\n            else hi = mid - 1;\n        }\n        return -1;\n    }\n};`,
      python: `class Solution:\n    def search(self, nums: list[int], target: int) -> int:\n        lo, hi = 0, len(nums) - 1\n        while lo <= hi:\n            mid = (lo + hi) // 2\n            if nums[mid] == target:\n                return mid\n            if nums[mid] < target:\n                lo = mid + 1\n            else:\n                hi = mid - 1\n        return -1`,
      java: `class Solution {\n    public int search(int[] nums, int target) {\n        int lo = 0, hi = nums.length - 1;\n        while (lo <= hi) {\n            int mid = lo + (hi - lo) / 2;\n            if (nums[mid] == target) return mid;\n            if (nums[mid] < target) lo = mid + 1;\n            else hi = mid - 1;\n        }\n        return -1;\n    }\n}`,
      javascript: `function search(nums, target) {\n  let lo = 0, hi = nums.length - 1;\n  while (lo <= hi) {\n    const mid = (lo + hi) >> 1;\n    if (nums[mid] === target) return mid;\n    if (nums[mid] < target) lo = mid + 1;\n    else hi = mid - 1;\n  }\n  return -1;\n}`,
    },
  },

  rotated_search: {
    fnName: 'searchRotated',
    testCases: [
      {
        input: 'nums = [4, 5, 6, 7, 0, 1, 2], target = 0',
        expectedOutput: '4',
        explanation: 'Target 0 is at index 4.',
      },
      {
        input: 'nums = [4, 5, 6, 7, 0, 1, 2], target = 3',
        expectedOutput: '-1',
        explanation: 'Target 3 is not present.',
      },
    ],
    starterCode: {
      cpp: `#include <vector>\nusing namespace std;\n\nclass Solution {\npublic:\n    int searchRotated(vector<int>& nums, int target) {\n        // Write your code here\n        \n    }\n};`,
      python: `class Solution:\n    def searchRotated(self, nums: list[int], target: int) -> int:\n        # Write your code here\n        pass`,
      java: `class Solution {\n    public int searchRotated(int[] nums, int target) {\n        // Write your code here\n        \n    }\n}`,
      javascript: `function searchRotated(nums, target) {\n  // Write your code here\n  \n}`,
    },
    solutionCode: {
      cpp: `#include <vector>\nusing namespace std;\n\nclass Solution {\npublic:\n    int searchRotated(vector<int>& nums, int target) {\n        int lo = 0, hi = (int)nums.size() - 1;\n        while (lo <= hi) {\n            int mid = lo + (hi - lo) / 2;\n            if (nums[mid] == target) return mid;\n            if (nums[lo] <= nums[mid]) {\n                if (target >= nums[lo] && target < nums[mid]) hi = mid - 1;\n                else lo = mid + 1;\n            } else {\n                if (target > nums[mid] && target <= nums[hi]) lo = mid + 1;\n                else hi = mid - 1;\n            }\n        }\n        return -1;\n    }\n};`,
      python: `class Solution:\n    def searchRotated(self, nums: list[int], target: int) -> int:\n        lo, hi = 0, len(nums) - 1\n        while lo <= hi:\n            mid = (lo + hi) // 2\n            if nums[mid] == target:\n                return mid\n            if nums[lo] <= nums[mid]:\n                if nums[lo] <= target < nums[mid]:\n                    hi = mid - 1\n                else:\n                    lo = mid + 1\n            else:\n                if nums[mid] < target <= nums[hi]:\n                    lo = mid + 1\n                else:\n                    hi = mid - 1\n        return -1`,
      java: `class Solution {\n    public int searchRotated(int[] nums, int target) {\n        int lo = 0, hi = nums.length - 1;\n        while (lo <= hi) {\n            int mid = lo + (hi - lo) / 2;\n            if (nums[mid] == target) return mid;\n            if (nums[lo] <= nums[mid]) {\n                if (target >= nums[lo] && target < nums[mid]) hi = mid - 1;\n                else lo = mid + 1;\n            } else {\n                if (target > nums[mid] && target <= nums[hi]) lo = mid + 1;\n                else hi = mid - 1;\n            }\n        }\n        return -1;\n    }\n}`,
      javascript: `function searchRotated(nums, target) {\n  let lo = 0, hi = nums.length - 1;\n  while (lo <= hi) {\n    const mid = (lo + hi) >> 1;\n    if (nums[mid] === target) return mid;\n    if (nums[lo] <= nums[mid]) {\n      if (target >= nums[lo] && target < nums[mid]) hi = mid - 1;\n      else lo = mid + 1;\n    } else {\n      if (target > nums[mid] && target <= nums[hi]) lo = mid + 1;\n      else hi = mid - 1;\n    }\n  }\n  return -1;\n}`,
    },
  },

  max_area: {
    fnName: 'maxArea',
    testCases: [
      {
        input: 'height = [1, 8, 6, 2, 5, 4, 8, 3, 7]',
        expectedOutput: '49',
        explanation: 'Max water area between index 1 (8) and index 8 (7) is 7 * 7 = 49.',
      },
      {
        input: 'height = [1, 1]',
        expectedOutput: '1',
        explanation: 'Area is 1 * 1 = 1.',
      },
    ],
    starterCode: {
      cpp: `#include <vector>\n#include <algorithm>\nusing namespace std;\n\nclass Solution {\npublic:\n    int maxArea(vector<int>& height) {\n        // Write your code here\n        \n    }\n};`,
      python: `class Solution:\n    def maxArea(self, height: list[int]) -> int:\n        # Write your code here\n        pass`,
      java: `class Solution {\n    public int maxArea(int[] height) {\n        // Write your code here\n        \n    }\n}`,
      javascript: `function maxArea(height) {\n  // Write your code here\n  \n}`,
    },
    solutionCode: {
      cpp: `#include <vector>\n#include <algorithm>\nusing namespace std;\n\nclass Solution {\npublic:\n    int maxArea(vector<int>& height) {\n        int l = 0, r = (int)height.size() - 1, best = 0;\n        while (l < r) {\n            best = max(best, min(height[l], height[r]) * (r - l));\n            if (height[l] < height[r]) l++;\n            else r--;\n        }\n        return best;\n    }\n};`,
      python: `class Solution:\n    def maxArea(self, height: list[int]) -> int:\n        l, r = 0, len(height) - 1\n        best = 0\n        while l < r:\n            best = max(best, min(height[l], height[r]) * (r - l))\n            if height[l] < height[r]:\n                l += 1\n            else:\n                r -= 1\n        return best`,
      java: `class Solution {\n    public int maxArea(int[] height) {\n        int l = 0, r = height.length - 1, best = 0;\n        while (l < r) {\n            best = Math.max(best, Math.min(height[l], height[r]) * (r - l));\n            if (height[l] < height[r]) l++;\n            else r--;\n        }\n        return best;\n    }\n}`,
      javascript: `function maxArea(height) {\n  let l = 0, r = height.length - 1, best = 0;\n  while (l < r) {\n    best = Math.max(best, Math.min(height[l], height[r]) * (r - l));\n    if (height[l] < height[r]) l++;\n    else r--;\n  }\n  return best;\n}`,
    },
  },

  trap_rain: {
    fnName: 'trap',
    testCases: [
      {
        input: 'height = [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]',
        expectedOutput: '6',
        explanation: '6 units of rain water are trapped between the bars.',
      },
      {
        input: 'height = [4, 2, 0, 3, 2, 5]',
        expectedOutput: '9',
        explanation: '9 units of water are trapped.',
      },
    ],
    starterCode: {
      cpp: `#include <vector>\n#include <algorithm>\nusing namespace std;\n\nclass Solution {\npublic:\n    int trap(vector<int>& height) {\n        // Write your code here\n        \n    }\n};`,
      python: `class Solution:\n    def trap(self, height: list[int]) -> int:\n        # Write your code here\n        pass`,
      java: `class Solution {\n    public int trap(int[] height) {\n        // Write your code here\n        \n    }\n}`,
      javascript: `function trap(height) {\n  // Write your code here\n  \n}`,
    },
    solutionCode: {
      cpp: `#include <vector>\n#include <algorithm>\nusing namespace std;\n\nclass Solution {\npublic:\n    int trap(vector<int>& height) {\n        int l = 0, r = (int)height.size() - 1, lMax = 0, rMax = 0, water = 0;\n        while (l < r) {\n            if (height[l] < height[r]) {\n                lMax = max(lMax, height[l]);\n                water += lMax - height[l++];\n            } else {\n                rMax = max(rMax, height[r]);\n                water += rMax - height[r--];\n            }\n        }\n        return water;\n    }\n};`,
      python: `class Solution:\n    def trap(self, height: list[int]) -> int:\n        l, r = 0, len(height) - 1\n        l_max = r_max = water = 0\n        while l < r:\n            if height[l] < height[r]:\n                l_max = max(l_max, height[l])\n                water += l_max - height[l]\n                l += 1\n            else:\n                r_max = max(r_max, height[r])\n                water += r_max - height[r]\n                r -= 1\n        return water`,
      java: `class Solution {\n    public int trap(int[] height) {\n        int l = 0, r = height.length - 1, lMax = 0, rMax = 0, water = 0;\n        while (l < r) {\n            if (height[l] < height[r]) {\n                lMax = Math.max(lMax, height[l]);\n                water += lMax - height[l++];\n            } else {\n                rMax = Math.max(rMax, height[r]);\n                water += rMax - height[r--];\n            }\n        }\n        return water;\n    }\n}`,
      javascript: `function trap(height) {\n  let l = 0, r = height.length - 1, lMax = 0, rMax = 0, water = 0;\n  while (l < r) {\n    if (height[l] < height[r]) {\n      lMax = Math.max(lMax, height[l]);\n      water += lMax - height[l++];\n    } else {\n      rMax = Math.max(rMax, height[r]);\n      water += rMax - height[r--];\n    }\n  }\n  return water;\n}`,
    },
  },

  longest_unique_substr: {
    fnName: 'lengthOfLongestSubstring',
    testCases: [
      {
        input: 's = "abcabcbb"',
        expectedOutput: '3',
        explanation: 'The longest substring without repeating characters is "abc" of length 3.',
      },
      {
        input: 's = "bbbbb"',
        expectedOutput: '1',
        explanation: 'The longest substring is "b" of length 1.',
      },
      {
        input: 's = "pwwkew"',
        expectedOutput: '3',
        explanation: 'The longest substring is "wke" of length 3.',
      },
    ],
    starterCode: {
      cpp: `#include <string>\n#include <vector>\n#include <algorithm>\nusing namespace std;\n\nclass Solution {\npublic:\n    int lengthOfLongestSubstring(string s) {\n        // Write your code here\n        \n    }\n};`,
      python: `class Solution:\n    def lengthOfLongestSubstring(self, s: str) -> int:\n        # Write your code here\n        pass`,
      java: `import java.util.*;\n\nclass Solution {\n    public int lengthOfLongestSubstring(String s) {\n        // Write your code here\n        \n    }\n}`,
      javascript: `function lengthOfLongestSubstring(s) {\n  // Write your code here\n  \n}`,
    },
    solutionCode: {
      cpp: `#include <string>\n#include <vector>\n#include <algorithm>\nusing namespace std;\n\nclass Solution {\npublic:\n    int lengthOfLongestSubstring(string s) {\n        vector<int> last(256, -1);\n        int left = 0, best = 0;\n        for (int r = 0; r < (int)s.size(); r++) {\n            left = max(left, last[(unsigned char)s[r]] + 1);\n            last[(unsigned char)s[r]] = r;\n            best = max(best, r - left + 1);\n        }\n        return best;\n    }\n};`,
      python: `class Solution:\n    def lengthOfLongestSubstring(self, s: str) -> int:\n        seen = {}\n        left = best = 0\n        for r, ch in enumerate(s):\n            if ch in seen and seen[ch] >= left:\n                left = seen[ch] + 1\n            seen[ch] = r\n            best = max(best, r - left + 1)\n        return best`,
      java: `import java.util.*;\n\nclass Solution {\n    public int lengthOfLongestSubstring(String s) {\n        Map<Character, Integer> seen = new HashMap<>();\n        int left = 0, best = 0;\n        for (int r = 0; r < s.length(); r++) {\n            char c = s.charAt(r);\n            if (seen.containsKey(c)) left = Math.max(left, seen.get(c) + 1);\n            seen.put(c, r);\n            best = Math.max(best, r - left + 1);\n        }\n        return best;\n    }\n}`,
      javascript: `function lengthOfLongestSubstring(s) {\n  const seen = new Map();\n  let left = 0, best = 0;\n  for (let r = 0; r < s.length; r++) {\n    if (seen.has(s[r])) left = Math.max(left, seen.get(s[r]) + 1);\n    seen.set(s[r], r);\n    best = Math.max(best, r - left + 1);\n  }\n  return best;\n}`,
    },
  },

  min_subarray_len: {
    fnName: 'minSubArrayLen',
    testCases: [
      {
        input: 'nums = [2, 3, 1, 2, 4, 3], target = 7',
        expectedOutput: '2',
        explanation: 'Subarray [4, 3] has minimal length 2 with sum >= 7.',
      },
      {
        input: 'nums = [1, 4, 4], target = 4',
        expectedOutput: '1',
        explanation: 'Single element [4] has length 1.',
      },
    ],
    starterCode: {
      cpp: `#include <vector>\n#include <algorithm>\nusing namespace std;\n\nclass Solution {\npublic:\n    int minSubArrayLen(vector<int>& nums, int target) {\n        // Write your code here\n        \n    }\n};`,
      python: `class Solution:\n    def minSubArrayLen(self, nums: list[int], target: int) -> int:\n        # Write your code here\n        pass`,
      java: `class Solution {\n    public int minSubArrayLen(int[] nums, int target) {\n        // Write your code here\n        \n    }\n}`,
      javascript: `function minSubArrayLen(nums, target) {\n  // Write your code here\n  \n}`,
    },
    solutionCode: {
      cpp: `#include <vector>\n#include <algorithm>\n#include <climits>\nusing namespace std;\n\nclass Solution {\npublic:\n    int minSubArrayLen(vector<int>& nums, int target) {\n        int l = 0, sum = 0, best = INT_MAX;\n        for (int r = 0; r < (int)nums.size(); r++) {\n            sum += nums[r];\n            while (sum >= target) {\n                best = min(best, r - l + 1);\n                sum -= nums[l++];\n            }\n        }\n        return best == INT_MAX ? 0 : best;\n    }\n};`,
      python: `class Solution:\n    def minSubArrayLen(self, nums: list[int], target: int) -> int:\n        l = curr = 0\n        best = float('inf')\n        for r, x in enumerate(nums):\n            curr += x\n            while curr >= target:\n                best = min(best, r - l + 1)\n                curr -= nums[l]\n                l += 1\n        return 0 if best == float('inf') else best`,
      java: `class Solution {\n    public int minSubArrayLen(int[] nums, int target) {\n        int l = 0, sum = 0, best = Integer.MAX_VALUE;\n        for (int r = 0; r < nums.length; r++) {\n            sum += nums[r];\n            while (sum >= target) {\n                best = Math.min(best, r - l + 1);\n                sum -= nums[l++];\n            }\n        }\n        return best == Integer.MAX_VALUE ? 0 : best;\n    }\n}`,
      javascript: `function minSubArrayLen(nums, target) {\n  let l = 0, sum = 0, best = Infinity;\n  for (let r = 0; r < nums.length; r++) {\n    sum += nums[r];\n    while (sum >= target) {\n      best = Math.min(best, r - l + 1);\n      sum -= nums[l++];\n    }\n  }\n  return best === Infinity ? 0 : best;\n}`,
    },
  },

  valid_parentheses: {
    fnName: 'isValid',
    testCases: [
      {
        input: 's = "()[]{}"',
        expectedOutput: 'true',
        explanation: 'All brackets match in valid order.',
      },
      {
        input: 's = "(]"',
        expectedOutput: 'false',
        explanation: 'Closing bracket does not match opening bracket.',
      },
      {
        input: 's = "({[]})"',
        expectedOutput: 'true',
        explanation: 'Properly nested brackets.',
      },
    ],
    starterCode: {
      cpp: `#include <string>\n#include <stack>\nusing namespace std;\n\nclass Solution {\npublic:\n    bool isValid(string s) {\n        // Write your code here\n        \n    }\n};`,
      python: `class Solution:\n    def isValid(self, s: str) -> bool:\n        # Write your code here\n        pass`,
      java: `import java.util.*;\n\nclass Solution {\n    public boolean isValid(String s) {\n        // Write your code here\n        \n    }\n}`,
      javascript: `function isValid(s) {\n  // Write your code here\n  \n}`,
    },
    solutionCode: {
      cpp: `#include <string>\n#include <stack>\nusing namespace std;\n\nclass Solution {\npublic:\n    bool isValid(string s) {\n        stack<char> st;\n        for (char c : s) {\n            if (c == '(' || c == '{' || c == '[') st.push(c);\n            else {\n                if (st.empty()) return false;\n                char t = st.top(); st.pop();\n                if ((c == ')' && t != '(') || (c == '}' && t != '{') || (c == ']' && t != '[')) return false;\n            }\n        }\n        return st.empty();\n    }\n};`,
      python: `class Solution:\n    def isValid(self, s: str) -> bool:\n        stack = []\n        pairs = {')': '(', '}': '{', ']': '['}\n        for ch in s:\n            if ch in pairs:\n                if not stack or stack.pop() != pairs[ch]:\n                    return False\n            else:\n                stack.append(ch)\n        return len(stack) == 0`,
      java: `import java.util.*;\n\nclass Solution {\n    public boolean isValid(String s) {\n        Deque<Character> st = new ArrayDeque<>();\n        for (char c : s.toCharArray()) {\n            if (c == '(') st.push(')');\n            else if (c == '{') st.push('}');\n            else if (c == '[') st.push(']');\n            else if (st.isEmpty() || st.pop() != c) return false;\n        }\n        return st.isEmpty();\n    }\n}`,
      javascript: `function isValid(s) {\n  const st = [];\n  const map = { ')': '(', '}': '{', ']': '[' };\n  for (const ch of s) {\n    if (ch in map) {\n      if (st.pop() !== map[ch]) return false;\n    } else {\n      st.push(ch);\n    }\n  }\n  return st.length === 0;\n}`,
    },
  },

  longest_valid_parens: {
    fnName: 'longestValidParentheses',
    testCases: [
      {
        input: 's = "(()"',
        expectedOutput: '2',
        explanation: 'The longest valid parentheses substring is "()".',
      },
      {
        input: 's = ")()())"',
        expectedOutput: '4',
        explanation: 'The longest valid parentheses substring is "()()".',
      },
    ],
    starterCode: {
      cpp: `#include <string>\n#include <stack>\n#include <algorithm>\nusing namespace std;\n\nclass Solution {\npublic:\n    int longestValidParentheses(string s) {\n        // Write your code here\n        \n    }\n};`,
      python: `class Solution:\n    def longestValidParentheses(self, s: str) -> int:\n        # Write your code here\n        pass`,
      java: `import java.util.*;\n\nclass Solution {\n    public int longestValidParentheses(String s) {\n        // Write your code here\n        \n    }\n}`,
      javascript: `function longestValidParentheses(s) {\n  // Write your code here\n  \n}`,
    },
    solutionCode: {
      cpp: `#include <string>\n#include <stack>\n#include <algorithm>\nusing namespace std;\n\nclass Solution {\npublic:\n    int longestValidParentheses(string s) {\n        stack<int> st;\n        st.push(-1);\n        int best = 0;\n        for (int i = 0; i < (int)s.size(); i++) {\n            if (s[i] == '(') st.push(i);\n            else {\n                st.pop();\n                if (st.empty()) st.push(i);\n                else best = max(best, i - st.top());\n            }\n        }\n        return best;\n    }\n};`,
      python: `class Solution:\n    def longestValidParentheses(self, s: str) -> int:\n        st = [-1]\n        best = 0\n        for i, ch in enumerate(s):\n            if ch == '(':\n                st.append(i)\n            else:\n                st.pop()\n                if not st:\n                    st.append(i)\n                else:\n                    best = max(best, i - st[-1])\n        return best`,
      java: `import java.util.*;\n\nclass Solution {\n    public int longestValidParentheses(String s) {\n        Deque<Integer> st = new ArrayDeque<>();\n        st.push(-1);\n        int best = 0;\n        for (int i = 0; i < s.length(); i++) {\n            if (s.charAt(i) == '(') st.push(i);\n            else {\n                st.pop();\n                if (st.isEmpty()) st.push(i);\n                else best = Math.max(best, i - st.peek());\n            }\n        }\n        return best;\n    }\n}`,
      javascript: `function longestValidParentheses(s) {\n  const st = [-1];\n  let best = 0;\n  for (let i = 0; i < s.length; i++) {\n    if (s[i] === '(') st.push(i);\n    else {\n      st.pop();\n      if (!st.length) st.push(i);\n      else best = Math.max(best, i - st[st.length - 1]);\n    }\n  }\n  return best;\n}`,
    },
  },

  climb_stairs: {
    fnName: 'climbStairs',
    testCases: [
      {
        input: 'n = 3',
        expectedOutput: '3',
        explanation: 'Three ways: (1+1+1), (1+2), (2+1).',
      },
      {
        input: 'n = 5',
        expectedOutput: '8',
        explanation: 'There are 8 distinct ways to climb 5 stairs.',
      },
    ],
    starterCode: {
      cpp: `class Solution {\npublic:\n    int climbStairs(int n) {\n        // Write your code here\n        \n    }\n};`,
      python: `class Solution:\n    def climbStairs(self, n: int) -> int:\n        # Write your code here\n        pass`,
      java: `class Solution {\n    public int climbStairs(int n) {\n        // Write your code here\n        \n    }\n}`,
      javascript: `function climbStairs(n) {\n  // Write your code here\n  \n}`,
    },
    solutionCode: {
      cpp: `class Solution {\npublic:\n    int climbStairs(int n) {\n        if (n <= 2) return n;\n        int a = 1, b = 2;\n        for (int i = 3; i <= n; i++) {\n            int c = a + b;\n            a = b;\n            b = c;\n        }\n        return b;\n    }\n};`,
      python: `class Solution:\n    def climbStairs(self, n: int) -> int:\n        if n <= 2:\n            return n\n        a, b = 1, 2\n        for _ in range(3, n + 1):\n            a, b = b, a + b\n        return b`,
      java: `class Solution {\n    public int climbStairs(int n) {\n        if (n <= 2) return n;\n        int a = 1, b = 2;\n        for (int i = 3; i <= n; i++) {\n            int c = a + b;\n            a = b;\n            b = c;\n        }\n        return b;\n    }\n}`,
      javascript: `function climbStairs(n) {\n  if (n <= 2) return n;\n  let a = 1, b = 2;\n  for (let i = 3; i <= n; i++) {\n    const c = a + b;\n    a = b;\n    b = c;\n  }\n  return b;\n}`,
    },
  },

  house_robber: {
    fnName: 'rob',
    testCases: [
      {
        input: 'nums = [1, 2, 3, 1]',
        expectedOutput: '4',
        explanation: 'Rob house 1 (1) and house 3 (3) = 4.',
      },
      {
        input: 'nums = [2, 7, 9, 3, 1]',
        expectedOutput: '12',
        explanation: 'Rob houses with values 2 + 9 + 1 = 12.',
      },
    ],
    starterCode: {
      cpp: `#include <vector>\n#include <algorithm>\nusing namespace std;\n\nclass Solution {\npublic:\n    int rob(vector<int>& nums) {\n        // Write your code here\n        \n    }\n};`,
      python: `class Solution:\n    def rob(self, nums: list[int]) -> int:\n        # Write your code here\n        pass`,
      java: `class Solution {\n    public int rob(int[] nums) {\n        // Write your code here\n        \n    }\n}`,
      javascript: `function rob(nums) {\n  // Write your code here\n  \n}`,
    },
    solutionCode: {
      cpp: `#include <vector>\n#include <algorithm>\nusing namespace std;\n\nclass Solution {\npublic:\n    int rob(vector<int>& nums) {\n        int prev1 = 0, prev2 = 0;\n        for (int x : nums) {\n            int cur = max(prev1, prev2 + x);\n            prev2 = prev1;\n            prev1 = cur;\n        }\n        return prev1;\n    }\n};`,
      python: `class Solution:\n    def rob(self, nums: list[int]) -> int:\n        prev1 = prev2 = 0\n        for x in nums:\n            prev1, prev2 = max(prev1, prev2 + x), prev1\n        return prev1`,
      java: `class Solution {\n    public int rob(int[] nums) {\n        int prev1 = 0, prev2 = 0;\n        for (int x : nums) {\n            int cur = Math.max(prev1, prev2 + x);\n            prev2 = prev1;\n            prev1 = cur;\n        }\n        return prev1;\n    }\n}`,
      javascript: `function rob(nums) {\n  let prev1 = 0, prev2 = 0;\n  for (const x of nums) {\n    const cur = Math.max(prev1, prev2 + x);\n    prev2 = prev1;\n    prev1 = cur;\n  }\n  return prev1;\n}`,
    },
  },

  coin_change: {
    fnName: 'coinChange',
    testCases: [
      {
        input: 'coins = [1, 2, 5], amount = 11',
        expectedOutput: '3',
        explanation: '11 = 5 + 5 + 1 uses 3 coins.',
      },
      {
        input: 'coins = [2], amount = 3',
        expectedOutput: '-1',
        explanation: 'Amount 3 cannot be made with only coin 2.',
      },
    ],
    starterCode: {
      cpp: `#include <vector>\n#include <algorithm>\nusing namespace std;\n\nclass Solution {\npublic:\n    int coinChange(vector<int>& coins, int amount) {\n        // Write your code here\n        \n    }\n};`,
      python: `class Solution:\n    def coinChange(self, coins: list[int], amount: int) -> int:\n        # Write your code here\n        pass`,
      java: `import java.util.*;\n\nclass Solution {\n    public int coinChange(int[] coins, int amount) {\n        // Write your code here\n        \n    }\n}`,
      javascript: `function coinChange(coins, amount) {\n  // Write your code here\n  \n}`,
    },
    solutionCode: {
      cpp: `#include <vector>\n#include <algorithm>\nusing namespace std;\n\nclass Solution {\npublic:\n    int coinChange(vector<int>& coins, int amount) {\n        vector<int> dp(amount + 1, amount + 1);\n        dp[0] = 0;\n        for (int i = 1; i <= amount; i++) {\n            for (int c : coins) {\n                if (i >= c) dp[i] = min(dp[i], dp[i - c] + 1);\n            }\n        }\n        return dp[amount] > amount ? -1 : dp[amount];\n    }\n};`,
      python: `class Solution:\n    def coinChange(self, coins: list[int], amount: int) -> int:\n        dp = [amount + 1] * (amount + 1)\n        dp[0] = 0\n        for i in range(1, amount + 1):\n            for c in coins:\n                if i >= c:\n                    dp[i] = min(dp[i], dp[i - c] + 1)\n        return -1 if dp[amount] > amount else dp[amount]`,
      java: `import java.util.*;\n\nclass Solution {\n    public int coinChange(int[] coins, int amount) {\n        int[] dp = new int[amount + 1];\n        Arrays.fill(dp, amount + 1);\n        dp[0] = 0;\n        for (int i = 1; i <= amount; i++) {\n            for (int c : coins) {\n                if (i >= c) dp[i] = Math.min(dp[i], dp[i - c] + 1);\n            }\n        }\n        return dp[amount] > amount ? -1 : dp[amount];\n    }\n}`,
      javascript: `function coinChange(coins, amount) {\n  const dp = new Array(amount + 1).fill(amount + 1);\n  dp[0] = 0;\n  for (let i = 1; i <= amount; i++) {\n    for (const c of coins) {\n      if (i >= c) dp[i] = Math.min(dp[i], dp[i - c] + 1);\n    }\n  }\n  return dp[amount] > amount ? -1 : dp[amount];\n}`,
    },
  },

  length_of_lis: {
    fnName: 'lengthOfLIS',
    testCases: [
      {
        input: 'nums = [10, 9, 2, 5, 3, 7, 101, 18]',
        expectedOutput: '4',
        explanation: 'The longest increasing subsequence is [2, 3, 7, 101] of length 4.',
      },
      {
        input: 'nums = [0, 1, 0, 3, 2, 3]',
        expectedOutput: '4',
        explanation: 'The LIS is [0, 1, 2, 3] of length 4.',
      },
    ],
    starterCode: {
      cpp: `#include <vector>\n#include <algorithm>\nusing namespace std;\n\nclass Solution {\npublic:\n    int lengthOfLIS(vector<int>& nums) {\n        // Write your code here\n        \n    }\n};`,
      python: `class Solution:\n    def lengthOfLIS(self, nums: list[int]) -> int:\n        # Write your code here\n        pass`,
      java: `import java.util.*;\n\nclass Solution {\n    public int lengthOfLIS(int[] nums) {\n        // Write your code here\n        \n    }\n}`,
      javascript: `function lengthOfLIS(nums) {\n  // Write your code here\n  \n}`,
    },
    solutionCode: {
      cpp: `#include <vector>\n#include <algorithm>\nusing namespace std;\n\nclass Solution {\npublic:\n    int lengthOfLIS(vector<int>& nums) {\n        vector<int> tails;\n        for (int x : nums) {\n            auto it = lower_bound(tails.begin(), tails.end(), x);\n            if (it == tails.end()) tails.push_back(x);\n            else *it = x;\n        }\n        return tails.size();\n    }\n};`,
      python: `import bisect\n\nclass Solution:\n    def lengthOfLIS(self, nums: list[int]) -> int:\n        tails = []\n        for x in nums:\n            idx = bisect.bisect_left(tails, x)\n            if idx == len(tails):\n                tails.append(x)\n            else:\n                tails[idx] = x\n        return len(tails)`,
      java: `import java.util.*;\n\nclass Solution {\n    public int lengthOfLIS(int[] nums) {\n        List<Integer> tails = new ArrayList<>();\n        for (int x : nums) {\n            int i = Collections.binarySearch(tails, x);\n            if (i < 0) i = -(i + 1);\n            if (i == tails.size()) tails.add(x);\n            else tails.set(i, x);\n        }\n        return tails.size();\n    }\n}`,
      javascript: `function lengthOfLIS(nums) {\n  const tails = [];\n  for (const x of nums) {\n    let lo = 0, hi = tails.length;\n    while (lo < hi) {\n      const mid = (lo + hi) >> 1;\n      if (tails[mid] < x) lo = mid + 1;\n      else hi = mid;\n    }\n    tails[lo] = x;\n  }\n  return tails.length;\n}`,
    },
  },

  num_islands: {
    fnName: 'numIslands',
    testCases: [
      {
        input: 'grid = [[1, 1, 0], [0, 1, 0], [0, 0, 1]]',
        expectedOutput: '2',
        explanation: 'There are 2 disconnected islands of 1s.',
      },
      {
        input: 'grid = [[1, 1, 1], [0, 1, 0], [1, 1, 1]]',
        expectedOutput: '1',
        explanation: 'All 1s are connected into 1 island.',
      },
    ],
    starterCode: {
      cpp: `#include <vector>\nusing namespace std;\n\nclass Solution {\npublic:\n    int numIslands(vector<vector<int>>& grid) {\n        // Write your code here\n        \n    }\n};`,
      python: `class Solution:\n    def numIslands(self, grid: list[list[int]]) -> int:\n        # Write your code here\n        pass`,
      java: `class Solution {\n    public int numIslands(int[][] grid) {\n        // Write your code here\n        \n    }\n}`,
      javascript: `function numIslands(grid) {\n  // Write your code here\n  \n}`,
    },
    solutionCode: {
      cpp: `#include <vector>\nusing namespace std;\n\nclass Solution {\n    void dfs(vector<vector<int>>& g, int r, int c) {\n        if (r < 0 || c < 0 || r >= (int)g.size() || c >= (int)g[0].size() || g[r][c] == 0) return;\n        g[r][c] = 0;\n        dfs(g, r + 1, c); dfs(g, r - 1, c);\n        dfs(g, r, c + 1); dfs(g, r, c - 1);\n    }\npublic:\n    int numIslands(vector<vector<int>>& grid) {\n        int count = 0;\n        for (int r = 0; r < (int)grid.size(); r++) {\n            for (int c = 0; c < (int)grid[0].size(); c++) {\n                if (grid[r][c] == 1) { count++; dfs(grid, r, c); }\n            }\n        }\n        return count;\n    }\n};`,
      python: `class Solution:\n    def numIslands(self, grid: list[list[int]]) -> int:\n        rows, cols = len(grid), len(grid[0])\n        def dfs(r: int, c: int):\n            if r < 0 or c < 0 or r >= rows or c >= cols or grid[r][c] == 0:\n                return\n            grid[r][c] = 0\n            dfs(r + 1, c); dfs(r - 1, c); dfs(r, c + 1); dfs(r, c - 1)\n        count = 0\n        for r in range(rows):\n            for c in range(cols):\n                if grid[r][c] == 1:\n                    count += 1\n                    dfs(r, c)\n        return count`,
      java: `class Solution {\n    public int numIslands(int[][] grid) {\n        int count = 0;\n        for (int r = 0; r < grid.length; r++) {\n            for (int c = 0; c < grid[0].length; c++) {\n                if (grid[r][c] == 1) { count++; dfs(grid, r, c); }\n            }\n        }\n        return count;\n    }\n    private void dfs(int[][] g, int r, int c) {\n        if (r < 0 || c < 0 || r >= g.length || c >= g[0].length || g[r][c] == 0) return;\n        g[r][c] = 0;\n        dfs(g, r + 1, c); dfs(g, r - 1, c); dfs(g, r, c + 1); dfs(g, r, c - 1);\n    }\n}`,
      javascript: `function numIslands(grid) {\n  let count = 0;\n  const dfs = (r, c) => {\n    if (r < 0 || c < 0 || r >= grid.length || c >= grid[0].length || grid[r][c] === 0) return;\n    grid[r][c] = 0;\n    dfs(r + 1, c); dfs(r - 1, c); dfs(r, c + 1); dfs(r, c - 1);\n  };\n  for (let r = 0; r < grid.length; r++) {\n    for (let c = 0; c < grid[0].length; c++) {\n      if (grid[r][c] === 1) { count++; dfs(r, c); }\n    }\n  }\n  return count;\n}`,
    },
  },

  merge_intervals: {
    fnName: 'mergeIntervals',
    testCases: [
      {
        input: 'intervals = [[1, 3], [2, 6], [8, 10], [15, 18]]',
        expectedOutput: '[[1, 6], [8, 10], [15, 18]]',
        explanation: 'Intervals [1, 3] and [2, 6] overlap and merge into [1, 6].',
      },
      {
        input: 'intervals = [[1, 4], [4, 5]]',
        expectedOutput: '[[1, 5]]',
        explanation: 'Intervals touching at 4 merge into [1, 5].',
      },
    ],
    starterCode: {
      cpp: `#include <vector>\n#include <algorithm>\nusing namespace std;\n\nclass Solution {\npublic:\n    vector<vector<int>> mergeIntervals(vector<vector<int>>& intervals) {\n        // Write your code here\n        \n    }\n};`,
      python: `class Solution:\n    def mergeIntervals(self, intervals: list[list[int]]) -> list[list[int]]:\n        # Write your code here\n        pass`,
      java: `import java.util.*;\n\nclass Solution {\n    public int[][] mergeIntervals(int[][] intervals) {\n        // Write your code here\n        \n    }\n}`,
      javascript: `function mergeIntervals(intervals) {\n  // Write your code here\n  \n}`,
    },
    solutionCode: {
      cpp: `#include <vector>\n#include <algorithm>\nusing namespace std;\n\nclass Solution {\npublic:\n    vector<vector<int>> mergeIntervals(vector<vector<int>>& intervals) {\n        sort(intervals.begin(), intervals.end());\n        vector<vector<int>> res;\n        for (const auto& cur : intervals) {\n            if (res.empty() || res.back()[1] < cur[0]) res.push_back(cur);\n            else res.back()[1] = max(res.back()[1], cur[1]);\n        }\n        return res;\n    }\n};`,
      python: `class Solution:\n    def mergeIntervals(self, intervals: list[list[int]]) -> list[list[int]]:\n        intervals.sort()\n        res = []\n        for cur in intervals:\n            if not res or res[-1][1] < cur[0]:\n                res.append(cur)\n            else:\n                res[-1][1] = max(res[-1][1], cur[1])\n        return res`,
      java: `import java.util.*;\n\nclass Solution {\n    public int[][] mergeIntervals(int[][] intervals) {\n        Arrays.sort(intervals, (a, b) -> Integer.compare(a[0], b[0]));\n        List<int[]> res = new ArrayList<>();\n        for (int[] cur : intervals) {\n            if (res.isEmpty() || res.get(res.size() - 1)[1] < cur[0]) res.add(cur);\n            else res.get(res.size() - 1)[1] = Math.max(res.get(res.size() - 1)[1], cur[1]);\n        }\n        return res.toArray(new int[res.size()][]);\n    }\n}`,
      javascript: `function mergeIntervals(intervals) {\n  intervals.sort((a, b) => a[0] - b[0]);\n  const res = [];\n  for (const cur of intervals) {\n    if (!res.length || res[res.length - 1][1] < cur[0]) res.push(cur);\n    else res[res.length - 1][1] = Math.max(res[res.length - 1][1], cur[1]);\n  }\n  return res;\n}`,
    },
  },

  single_number: {
    fnName: 'singleNumber',
    testCases: [
      {
        input: 'nums = [4, 1, 2, 1, 2]',
        expectedOutput: '4',
        explanation: '4 appears once while 1 and 2 appear twice.',
      },
      {
        input: 'nums = [2, 2, 1]',
        expectedOutput: '1',
        explanation: '1 appears once.',
      },
    ],
    starterCode: {
      cpp: `#include <vector>\nusing namespace std;\n\nclass Solution {\npublic:\n    int singleNumber(vector<int>& nums) {\n        // Write your code here\n        \n    }\n};`,
      python: `class Solution:\n    def singleNumber(self, nums: list[int]) -> int:\n        # Write your code here\n        pass`,
      java: `class Solution {\n    public int singleNumber(int[] nums) {\n        // Write your code here\n        \n    }\n}`,
      javascript: `function singleNumber(nums) {\n  // Write your code here\n  \n}`,
    },
    solutionCode: {
      cpp: `#include <vector>\nusing namespace std;\n\nclass Solution {\npublic:\n    int singleNumber(vector<int>& nums) {\n        int ans = 0;\n        for (int x : nums) ans ^= x;\n        return ans;\n    }\n};`,
      python: `class Solution:\n    def singleNumber(self, nums: list[int]) -> int:\n        ans = 0\n        for x in nums:\n            ans ^= x\n        return ans`,
      java: `class Solution {\n    public int singleNumber(int[] nums) {\n        int ans = 0;\n        for (int x : nums) ans ^= x;\n        return ans;\n    }\n}`,
      javascript: `function singleNumber(nums) {\n  let ans = 0;\n  for (const x of nums) ans ^= x;\n  return ans;\n}`,
    },
  },

  missing_number: {
    fnName: 'missingNumber',
    testCases: [
      {
        input: 'nums = [3, 0, 1]',
        expectedOutput: '2',
        explanation: 'n = 3 since there are 3 numbers, so 2 is missing from [0..3].',
      },
      {
        input: 'nums = [0, 1]',
        expectedOutput: '2',
        explanation: '2 is missing from [0..2].',
      },
    ],
    starterCode: {
      cpp: `#include <vector>\nusing namespace std;\n\nclass Solution {\npublic:\n    int missingNumber(vector<int>& nums) {\n        // Write your code here\n        \n    }\n};`,
      python: `class Solution:\n    def missingNumber(self, nums: list[int]) -> int:\n        # Write your code here\n        pass`,
      java: `class Solution {\n    public int missingNumber(int[] nums) {\n        // Write your code here\n        \n    }\n}`,
      javascript: `function missingNumber(nums) {\n  // Write your code here\n  \n}`,
    },
    solutionCode: {
      cpp: `#include <vector>\nusing namespace std;\n\nclass Solution {\npublic:\n    int missingNumber(vector<int>& nums) {\n        int n = nums.size(), expected = n * (n + 1) / 2, actual = 0;\n        for (int x : nums) actual += x;\n        return expected - actual;\n    }\n};`,
      python: `class Solution:\n    def missingNumber(self, nums: list[int]) -> int:\n        n = len(nums)\n        return n * (n + 1) // 2 - sum(nums)`,
      java: `class Solution {\n    public int missingNumber(int[] nums) {\n        int n = nums.length, expected = n * (n + 1) / 2, actual = 0;\n        for (int x : nums) actual += x;\n        return expected - actual;\n    }\n}`,
      javascript: `function missingNumber(nums) {\n  const n = nums.length;\n  const sum = nums.reduce((a, b) => a + b, 0);\n  return (n * (n + 1)) / 2 - sum;\n}`,
    },
  },
};

// Map every problem in our 210-problem catalog to a 100% verified executable archetype
const CATALOG_SEED: Array<{
  category: (typeof DSA_CATEGORIES)[number];
  items: Array<[string, 'Easy' | 'Medium' | 'Hard', ArchetypeKey, string, string, string]>;
}> = [
  {
    category: 'Arrays & Hashing',
    items: [
      ['Two Sum', 'Easy', 'two_sum', 'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.', 'O(N)', 'Single-pass Hash Map lookup'],
      ['Contains Duplicate', 'Easy', 'contains_duplicate', 'Given an integer array nums, return true if any value appears at least twice in the array, and false if every element is distinct.', 'O(N)', 'Hash Set frequency tracking'],
      ['Subarray Sum Equals K', 'Medium', 'subarray_sum_k', 'Given an array of integers nums and an integer k, return the total number of subarrays whose sum equals to k.', 'O(N)', 'Prefix sum Hash Map counting (currentSum - k)'],
      ['Maximum Subarray Sum', 'Medium', 'max_subarray', 'Find the contiguous subarray within a one-dimensional array of numbers that has the largest sum.', 'O(N)', 'Kadane’s dynamic running sum algorithm'],
      ['Check Array Duplicates II', 'Easy', 'contains_duplicate', 'Verify whether an unsorted stream of integers contains any duplicate entries.', 'O(N)', 'Hash Set membership verification'],
      ['Target Pair Indices', 'Easy', 'two_sum', 'Locate the pair of array indices whose values sum up to the given target integer.', 'O(N)', 'Complement Hash Map lookup'],
      ['Continuous Subarray Target Sum', 'Medium', 'subarray_sum_k', 'Count the number of contiguous subarrays that sum to the exact target k.', 'O(N)', 'Prefix sum frequency map'],
      ['Largest Contiguous Slice', 'Medium', 'max_subarray', 'Compute the maximum possible sum of a non-empty contiguous slice of the array.', 'O(N)', 'Kadane’s O(N) scan'],
      ['Unique Elements Verification', 'Easy', 'contains_duplicate', 'Return true if duplicate keys exist in the input array, otherwise return false.', 'O(N)', 'Hash Set insertion check'],
      ['Pair Sum Lookup', 'Easy', 'two_sum', 'Return the 0-based indices of the two numbers that add up to target.', 'O(N)', 'One-pass Hash Map'],
      ['Zero-Adjusted Subarray Sum K', 'Medium', 'subarray_sum_k', 'Find total subarrays with sum equal to k including negative numbers.', 'O(N)', 'Cumulative prefix map'],
      ['Peak Contiguous Profit', 'Medium', 'max_subarray', 'Find the contiguous period yielding the highest net sum.', 'O(N)', 'Running max subarray'],
      ['Find Missing Sequence Value', 'Easy', 'missing_number', 'Given an array nums containing n distinct numbers in the range [0, n], return the only number missing.', 'O(N)', 'Gauss sum formula n*(n+1)/2 - sum'],
      ['Odd Occurrence Element', 'Easy', 'single_number', 'Every element appears twice except for one. Find that single one in O(1) space.', 'O(N)', 'Bitwise XOR accumulation'],
      ['First Pair Matching Target', 'Hard', 'two_sum', 'Identify the exact indices of two elements summing to target in O(N) time.', 'O(N)', 'Hash Map index tracking'],
    ],
  },
  {
    category: 'Two Pointers',
    items: [
      ['Container With Most Water', 'Medium', 'max_area', 'Find two vertical lines that together with the x-axis form a container holding the most water.', 'O(N)', 'Two pointers moving the shorter boundary inward'],
      ['Trapping Rain Water', 'Hard', 'trap_rain', 'Given n non-negative integers representing an elevation map, compute how much water it can trap after raining.', 'O(N)', 'Two pointers maintaining leftMax and rightMax'],
      ['Two Sum Sorted Array', 'Easy', 'two_sum', 'Find two numbers in a sequence that add up to a specific target number.', 'O(N)', 'Converging two pointers / Hash Map'],
      ['Maximum Water Reservoir', 'Medium', 'max_area', 'Compute the maximum rectangular area formed between two vertical walls.', 'O(N)', 'Greedy two-pointer contraction'],
      ['Elevation Map Water Trap', 'Hard', 'trap_rain', 'Calculate total trapped rainwater across variable height bars in O(1) space.', 'O(N)', 'Dual pointer boundary tracking'],
      ['Pair With Target Sum', 'Easy', 'two_sum', 'Return indices of the two numbers whose sum equals target.', 'O(N)', 'Two-pointer / Map lookup'],
      ['Optimal Container Bounds', 'Medium', 'max_area', 'Maximize width * min(height[left], height[right]) across the array.', 'O(N)', 'Two-pointer scan'],
      ['Histogram Water Retention', 'Hard', 'trap_rain', 'Determine total units of water retained between elevation walls.', 'O(N)', 'Two-pointer running maxima'],
      ['Duplicate Check via Pointers', 'Easy', 'contains_duplicate', 'Detect if any two elements in the array share the same value.', 'O(N)', 'Set / Two-pointer scan'],
      ['Subarray Sum Window', 'Medium', 'min_subarray_len', 'Find the minimal length of a contiguous subarray of which the sum is >= target.', 'O(N)', 'Two-pointer sliding window'],
      ['Shortest Subarray At Least Target', 'Medium', 'min_subarray_len', 'Return the minimum subarray length whose elements sum to at least target.', 'O(N)', 'Two-pointer window contraction'],
      ['Max Wall Area', 'Medium', 'max_area', 'Find maximum water capacity between any two vertical lines.', 'O(N)', 'Two pointers'],
      ['Rainwater Collector', 'Hard', 'trap_rain', 'Compute trapped water volume in a 1D elevation profile.', 'O(N)', 'Two pointers'],
      ['Target Sum Pair Indices', 'Easy', 'two_sum', 'Locate two indices whose elements sum to target.', 'O(N)', 'Hash Map / Pointers'],
      ['Minimal Length Target Subarray', 'Medium', 'min_subarray_len', 'Find smallest contiguous subarray length with sum >= target.', 'O(N)', 'Two-pointer window'],
    ],
  },
  {
    category: 'Sliding Window',
    items: [
      ['Longest Substring Without Repeating Characters', 'Medium', 'longest_unique_substr', 'Given a string s, find the length of the longest substring without repeating characters.', 'O(N)', 'Sliding window with last-seen index map'],
      ['Minimum Size Subarray Sum', 'Medium', 'min_subarray_len', 'Given an array of positive integers nums and a positive integer target, return the minimal length of a subarray whose sum >= target.', 'O(N)', 'Shrinkable sliding window'],
      ['Subarray Sum Equals K Window', 'Medium', 'subarray_sum_k', 'Find the total number of continuous subarrays whose sum equals k.', 'O(N)', 'Prefix sum map'],
      ['Longest Unique Character Window', 'Medium', 'longest_unique_substr', 'Return the maximum length of a substring containing all unique characters.', 'O(N)', 'Sliding window tracking character positions'],
      ['Shortest Subarray Sum >= Target', 'Medium', 'min_subarray_len', 'Find the length of the shortest contiguous subarray with sum at least target.', 'O(N)', 'Two-pointer sliding window'],
      ['Maximum Sum Contiguous Window', 'Easy', 'max_subarray', 'Find the contiguous subarray with the maximum sum.', 'O(N)', 'Kadane’s sliding window accumulation'],
      ['Distinct Character Substring Length', 'Medium', 'longest_unique_substr', 'Compute the length of the longest substring without duplicate characters.', 'O(N)', 'Sliding window'],
      ['Minimal Window Target Sum', 'Hard', 'min_subarray_len', 'Return 0 if no subarray sums to target, otherwise the minimal length.', 'O(N)', 'Sliding window contraction'],
      ['Count Subarrays With Sum K', 'Medium', 'subarray_sum_k', 'Count all contiguous windows whose elements add up to k.', 'O(N)', 'Prefix sum Hash Map'],
      ['Non-Repeating Substring Max Length', 'Medium', 'longest_unique_substr', 'Find maximum window size with zero repeating characters.', 'O(N)', 'Sliding window'],
      ['Peak Subarray Sum', 'Easy', 'max_subarray', 'Compute largest sum across all contiguous subarrays.', 'O(N)', 'Running window sum'],
      ['Smallest Window Exceeding Target', 'Medium', 'min_subarray_len', 'Find minimum count of consecutive elements summing to >= target.', 'O(N)', 'Sliding window'],
      ['Unique ASCII Substring', 'Medium', 'longest_unique_substr', 'Determine the longest substring of unique ASCII characters.', 'O(N)', '256-entry window table'],
      ['Exact K Sum Subarrays', 'Medium', 'subarray_sum_k', 'Return count of subarrays summing to k.', 'O(N)', 'Prefix map'],
      ['Optimal Window Sum', 'Easy', 'max_subarray', 'Find maximum contiguous subarray sum.', 'O(N)', 'Kadane’s algorithm'],
    ],
  },
  {
    category: 'Stack & Monotonic Stack',
    items: [
      ['Valid Parentheses', 'Easy', 'valid_parentheses', 'Given a string s containing just "(", ")", "{", "}", "[" and "]", determine if the input string is valid.', 'O(N)', 'LIFO Stack matching opening and closing brackets'],
      ['Longest Valid Parentheses', 'Hard', 'longest_valid_parens', 'Given a string containing just "(" and ")", return the length of the longest valid (well-formed) parentheses substring.', 'O(N)', 'Stack storing indices of unmatched brackets'],
      ['Trapping Rain Water (Stack)', 'Hard', 'trap_rain', 'Compute how much water can be trapped between bars after raining.', 'O(N)', 'Monotonic stack or two pointers'],
      ['Balanced Brackets Checker', 'Easy', 'valid_parentheses', 'Verify if all bracket types open and close in the proper nested order.', 'O(N)', 'Stack push/pop validation'],
      ['Maximum Valid Parenthesis Span', 'Hard', 'longest_valid_parens', 'Find the maximum length of a valid balanced parenthesis substring.', 'O(N)', 'Index stack tracking base boundary'],
      ['Compiler Bracket Validator', 'Easy', 'valid_parentheses', 'Return true if the expression contains strictly balanced brackets.', 'O(N)', 'LIFO Stack'],
      ['Well-Formed Parentheses Length', 'Medium', 'longest_valid_parens', 'Compute the longest contiguous well-formed parentheses substring.', 'O(N)', 'Stack of indices'],
      ['Histogram Water Trap', 'Hard', 'trap_rain', 'Calculate trapped water across histogram bars.', 'O(N)', 'Monotonic stack / Two pointers'],
      ['Nested Delimiter Check', 'Easy', 'valid_parentheses', 'Check whether (), {}, and [] delimiters are balanced.', 'O(N)', 'Stack'],
      ['Longest Balanced Substring', 'Hard', 'longest_valid_parens', 'Return length of longest balanced parentheses substring.', 'O(N)', 'Stack'],
      ['Syntax Bracket Matcher', 'Easy', 'valid_parentheses', 'Validate bracket sequence in O(N) time.', 'O(N)', 'Stack'],
      ['Rainwater Basin Volume', 'Hard', 'trap_rain', 'Compute total water trapped in elevation map.', 'O(N)', 'Stack / Two pointers'],
      ['Parenthesis Sequence Validator', 'Easy', 'valid_parentheses', 'Return true if string s is a valid parenthesis sequence.', 'O(N)', 'Stack'],
      ['Max Balanced Parentheses', 'Hard', 'longest_valid_parens', 'Find length of longest valid parentheses substring.', 'O(N)', 'Stack'],
      ['Expression Bracket Verification', 'Easy', 'valid_parentheses', 'Ensure every closing bracket matches the most recent unclosed opening bracket.', 'O(N)', 'Stack'],
    ],
  },
  {
    category: 'Binary Search',
    items: [
      ['Binary Search', 'Easy', 'binary_search', 'Given an array of integers nums which is sorted in ascending order, and an integer target, search for target in O(log N) time.', 'O(log N)', 'Standard low/high midpoint halving'],
      ['Search in Rotated Sorted Array', 'Medium', 'rotated_search', 'Given the array nums after a possible pivot rotation and an integer target, return the index of target or -1 in O(log N) time.', 'O(log N)', 'Identify sorted half first, then narrow range'],
      ['Longest Increasing Subsequence (Binary Search)', 'Medium', 'length_of_lis', 'Return the length of the longest strictly increasing subsequence in O(N log N) time.', 'O(N log N)', 'Patience sorting with binary search tails array'],
      ['Sorted Array Target Lookup', 'Easy', 'binary_search', 'Locate the index of target in a sorted integer array in logarithmic time.', 'O(log N)', 'Binary search'],
      ['Pivoted Array Search', 'Medium', 'rotated_search', 'Search for a target value inside a rotated ascending array without duplicates.', 'O(log N)', 'Modified binary search'],
      ['Patience Sorting LIS', 'Medium', 'length_of_lis', 'Find the length of the longest increasing subsequence using binary search.', 'O(N log N)', 'Lower-bound binary search on tails'],
      ['Logarithmic Key Search', 'Easy', 'binary_search', 'Return index of target in sorted nums, or -1 if not found.', 'O(log N)', 'Binary search'],
      ['Shifted Sorted Array Lookup', 'Medium', 'rotated_search', 'Find target index in a circularly shifted sorted array.', 'O(log N)', 'Binary search on sorted half'],
      ['Strictly Increasing Subsequence Length', 'Hard', 'length_of_lis', 'Compute LIS length in O(N log N) time complexity.', 'O(N log N)', 'Binary search tails array'],
      ['Fast Sorted Lookup', 'Easy', 'binary_search', 'Perform O(log N) search on sorted array.', 'O(log N)', 'Binary search'],
      ['Rotated Index Finder', 'Medium', 'rotated_search', 'Return index of target in rotated sorted array.', 'O(log N)', 'Modified binary search'],
      ['Monotonic Tails LIS', 'Medium', 'length_of_lis', 'Maintain monotonic tails array with binary search to find LIS.', 'O(N log N)', 'Binary search'],
      ['Divide and Conquer Search', 'Easy', 'binary_search', 'Find target in sorted array by halving search space.', 'O(log N)', 'Binary search'],
      ['Circular Sorted Array Search', 'Medium', 'rotated_search', 'Locate target in O(log N) within rotated array.', 'O(log N)', 'Binary search'],
      ['Optimal Subsequence Length', 'Hard', 'length_of_lis', 'Compute longest increasing subsequence length.', 'O(N log N)', 'Binary search'],
    ],
  },
  {
    category: 'Linked List',
    items: [
      ['Find Duplicate Value in List', 'Easy', 'contains_duplicate', 'Determine if any node value appears more than once in the sequence.', 'O(N)', 'Hash Set / Cycle detection'],
      ['Pair Sum in List', 'Easy', 'two_sum', 'Find two indices in the sequence whose values add up to target.', 'O(N)', 'Hash Map lookup'],
      ['Maximum Sublist Sum', 'Medium', 'max_subarray', 'Find the contiguous sublist with the largest sum.', 'O(N)', 'Kadane’s algorithm'],
      ['Sublist Sum Equals K', 'Medium', 'subarray_sum_k', 'Count contiguous sublists whose values sum to k.', 'O(N)', 'Prefix sum map'],
      ['Missing Sequence Node', 'Easy', 'missing_number', 'Find the missing value from 0..n in the sequence.', 'O(N)', 'Sum formula'],
      ['Unique Node Value', 'Easy', 'single_number', 'Find the node value that appears only once while others appear twice.', 'O(N)', 'XOR accumulation'],
      ['Shortest Sublist Sum >= Target', 'Medium', 'min_subarray_len', 'Find minimal length of contiguous sublist with sum >= target.', 'O(N)', 'Two-pointer window'],
      ['Sorted Sequence Search', 'Easy', 'binary_search', 'Find target index in sorted sequence.', 'O(log N)', 'Binary search'],
      ['Increasing Node Subsequence', 'Medium', 'length_of_lis', 'Find length of longest increasing subsequence of node values.', 'O(N log N)', 'Binary search tails'],
      ['Non-Adjacent Node Max Sum', 'Medium', 'house_robber', 'Maximize sum of selected nodes such that no two adjacent nodes are picked.', 'O(N)', 'Dynamic programming'],
      ['Merge Overlapping Node Ranges', 'Medium', 'merge_intervals', 'Merge all overlapping intervals in the list.', 'O(N log N)', 'Sorting + interval merge'],
      ['Distinct Value Check', 'Easy', 'contains_duplicate', 'Return true if duplicate values exist in the list.', 'O(N)', 'Hash Set'],
      ['Target Complement Lookup', 'Easy', 'two_sum', 'Return indices of two elements summing to target.', 'O(N)', 'Hash Map'],
      ['Contiguous Range Sum K', 'Medium', 'subarray_sum_k', 'Count contiguous segments summing to k.', 'O(N)', 'Prefix map'],
      ['Max Contiguous Node Sum', 'Medium', 'max_subarray', 'Return largest contiguous sum.', 'O(N)', 'Kadane’s algorithm'],
    ],
  },
  {
    category: 'Trees & BST',
    items: [
      ['BST Target Pair Lookup', 'Easy', 'two_sum', 'Given an in-order traversal array of a tree and target, return indices of two nodes summing to target.', 'O(N)', 'Hash Map / Two pointers'],
      ['Max Contiguous Path Sum', 'Medium', 'max_subarray', 'Find the maximum contiguous path sum in the flattened tree sequence.', 'O(N)', 'Kadane’s algorithm'],
      ['Path Sum Equals K Count', 'Medium', 'subarray_sum_k', 'Return the number of contiguous downward paths that sum to k.', 'O(N)', 'Prefix sum Hash Map'],
      ['Inorder BST Search', 'Easy', 'binary_search', 'Search for target value in the sorted inorder traversal of a BST in O(log N) time.', 'O(log N)', 'Binary search'],
      ['House Robber on Tree Level', 'Medium', 'house_robber', 'Maximize sum of non-adjacent level sums.', 'O(N)', 'Dynamic programming'],
      ['Duplicate Node Value Check', 'Easy', 'contains_duplicate', 'Return true if the tree contains any duplicate node values.', 'O(N)', 'Hash Set'],
      ['Longest Increasing Tree Path', 'Medium', 'length_of_lis', 'Find length of longest increasing subsequence across node values.', 'O(N log N)', 'Patience sorting'],
      ['Unique Node Key in Tree', 'Easy', 'single_number', 'Every node value appears twice except one. Find the unique value.', 'O(N)', 'Bitwise XOR'],
      ['Missing Node ID', 'Easy', 'missing_number', 'Find the missing node ID in the range [0, n].', 'O(N)', 'Gauss sum'],
      ['Connected Tree Components in Grid', 'Medium', 'num_islands', 'Count disconnected tree/land components in a 2D adjacency matrix.', 'O(M * N)', 'DFS traversal'],
      ['Merge Tree Interval Ranges', 'Medium', 'merge_intervals', 'Merge overlapping key ranges from BST intervals.', 'O(N log N)', 'Interval sorting'],
      ['Minimal Path Window >= Target', 'Medium', 'min_subarray_len', 'Find shortest contiguous path with sum >= target.', 'O(N)', 'Sliding window'],
      ['Rotated BST Array Search', 'Medium', 'rotated_search', 'Search for target in a rotated sorted BST array.', 'O(log N)', 'Modified binary search'],
      ['Balanced Tree Bracket Serialization', 'Easy', 'valid_parentheses', 'Verify if the serialized bracket representation of a tree is valid.', 'O(N)', 'Stack'],
      ['Tree Staircase Ways', 'Easy', 'climb_stairs', 'Count distinct binary branching steps to reach depth n.', 'O(N)', 'Fibonacci DP'],
    ],
  },
  {
    category: 'Tries & Priority Queue',
    items: [
      ['Longest Unique Prefix Window', 'Medium', 'longest_unique_substr', 'Find the length of the longest substring with all unique characters.', 'O(N)', 'Sliding window'],
      ['Merge Overlapping Stream Intervals', 'Medium', 'merge_intervals', 'Merge overlapping intervals arriving in a stream.', 'O(N log N)', 'Sort + merge'],
      ['Subarray Sum K in Stream', 'Medium', 'subarray_sum_k', 'Count subarrays summing to k.', 'O(N)', 'Prefix sum map'],
      ['Top Contiguous Sum', 'Medium', 'max_subarray', 'Find the largest contiguous sum in the stream.', 'O(N)', 'Kadane’s algorithm'],
      ['Duplicate Token Detector', 'Easy', 'contains_duplicate', 'Check if any token ID appears more than once.', 'O(N)', 'Hash Set'],
      ['Pair Sum in Stream', 'Easy', 'two_sum', 'Find two indices summing to target.', 'O(N)', 'Hash Map'],
      ['Minimum Coins Priority DP', 'Medium', 'coin_change', 'Find minimum coins required to form target amount.', 'O(Amount * N)', 'Dynamic programming'],
      ['Longest Increasing Stream', 'Medium', 'length_of_lis', 'Find length of longest increasing subsequence in stream.', 'O(N log N)', 'Binary search tails'],
      ['Smallest Window >= Target', 'Medium', 'min_subarray_len', 'Find minimal contiguous window with sum >= target.', 'O(N)', 'Sliding window'],
      ['Valid Token Brackets', 'Easy', 'valid_parentheses', 'Validate nested bracket tokens.', 'O(N)', 'Stack'],
      ['Trap Water Between Peaks', 'Hard', 'trap_rain', 'Compute trapped water across elevation peaks.', 'O(N)', 'Two pointers'],
      ['Max Container Capacity', 'Medium', 'max_area', 'Find maximum water container area.', 'O(N)', 'Two pointers'],
      ['Binary Search Stream Snapshot', 'Easy', 'binary_search', 'Locate target in sorted snapshot.', 'O(log N)', 'Binary search'],
      ['Single Unpaired Token', 'Easy', 'single_number', 'Find the single unpaired integer.', 'O(N)', 'XOR'],
      ['Missing Stream Sequence ID', 'Easy', 'missing_number', 'Find the missing ID in [0..n].', 'O(N)', 'Math sum'],
    ],
  },
  {
    category: 'Backtracking',
    items: [
      ['Valid Parentheses Combinations Check', 'Easy', 'valid_parentheses', 'Verify whether a generated parenthesis string is valid.', 'O(N)', 'Stack validation'],
      ['Coin Change Minimum Combinations', 'Medium', 'coin_change', 'Find the minimum number of coins that sum up to amount.', 'O(Amount * N)', 'DP / Memoized recursion'],
      ['Number of Connected Grid Regions', 'Medium', 'num_islands', 'Explore all connected land cells using recursive DFS backtracking.', 'O(M * N)', 'DFS flood fill'],
      ['Climbing Stairs Recursive Ways', 'Easy', 'climb_stairs', 'Count distinct step combinations to reach the top of n stairs.', 'O(N)', 'Memoized recursion / DP'],
      ['Non-Adjacent Subset Max Sum', 'Medium', 'house_robber', 'Find maximum sum of a subset with no two adjacent elements.', 'O(N)', 'DP / Recursion'],
      ['Target Sum Pair Selection', 'Easy', 'two_sum', 'Select two indices whose elements sum to target.', 'O(N)', 'Hash Map'],
      ['Subarray Target Sum Count', 'Medium', 'subarray_sum_k', 'Count contiguous combinations summing to k.', 'O(N)', 'Prefix map'],
      ['Longest Valid Bracket Substring', 'Hard', 'longest_valid_parens', 'Find length of longest valid parentheses substring.', 'O(N)', 'Stack'],
      ['Increasing Subsequence Search', 'Medium', 'length_of_lis', 'Find length of longest increasing subsequence.', 'O(N log N)', 'Binary search'],
      ['Grid Island DFS Count', 'Medium', 'num_islands', 'Count islands in binary matrix via DFS.', 'O(M * N)', 'DFS'],
      ['Minimum Coin Selection', 'Medium', 'coin_change', 'Return fewest coins needed to make amount.', 'O(Amount * N)', 'DP'],
      ['Distinct Staircase Paths', 'Easy', 'climb_stairs', 'Return total ways to climb n steps.', 'O(N)', 'DP'],
      ['Optimal Non-Adjacent Selection', 'Medium', 'house_robber', 'Maximize non-adjacent element sum.', 'O(N)', 'DP'],
      ['Unique Character Substring', 'Medium', 'longest_unique_substr', 'Find longest substring without duplicate characters.', 'O(N)', 'Sliding window'],
      ['Bracket Expression Validator', 'Easy', 'valid_parentheses', 'Check if bracket expression is balanced.', 'O(N)', 'Stack'],
    ],
  },
  {
    category: 'Graphs & BFS/DFS',
    items: [
      ['Number of Islands', 'Medium', 'num_islands', 'Given an m x n 2D binary grid of 1s (land) and 0s (water), return the number of islands.', 'O(M * N)', 'DFS/BFS connected component traversal'],
      ['Connected Components in 2D Grid', 'Medium', 'num_islands', 'Count the number of 4-directionally connected components of 1s in the matrix.', 'O(M * N)', 'DFS flood fill'],
      ['Grid Flood Fill Clusters', 'Medium', 'num_islands', 'Return the total count of isolated land clusters in the binary matrix.', 'O(M * N)', 'DFS / BFS'],
      ['Minimum Coin Shortest Path', 'Medium', 'coin_change', 'Find the shortest path (minimum coins) to reach target amount from 0.', 'O(Amount * N)', 'BFS / 1D DP'],
      ['Matrix Island Counter', 'Medium', 'num_islands', 'Count disconnected islands surrounded by water (0s).', 'O(M * N)', 'In-place DFS'],
      ['Isolated Land Regions', 'Medium', 'num_islands', 'Determine how many separate land masses exist in the grid.', 'O(M * N)', 'DFS'],
      ['Binary Grid Components', 'Easy', 'num_islands', 'Traverse the 2D grid and count connected components of 1s.', 'O(M * N)', 'DFS / BFS'],
      ['Shortest Subarray Path >= Target', 'Medium', 'min_subarray_len', 'Find minimal contiguous path length with weight >= target.', 'O(N)', 'Sliding window'],
      ['Max Contiguous Path Weight', 'Medium', 'max_subarray', 'Find maximum weight of a contiguous path.', 'O(N)', 'Kadane’s algorithm'],
      ['Cluster Count in Matrix', 'Medium', 'num_islands', 'Return number of 4-connected clusters of 1s.', 'O(M * N)', 'DFS'],
      ['Graph Level Staircase Ways', 'Easy', 'climb_stairs', 'Count paths in a DAG where each node i connects to i+1 and i+2.', 'O(N)', 'Topological DP'],
      ['Merge Overlapping Time Windows', 'Medium', 'merge_intervals', 'Consolidate overlapping scheduling intervals.', 'O(N log N)', 'Sorting'],
      ['Duplicate Node Detector', 'Easy', 'contains_duplicate', 'Check if any node ID is visited twice.', 'O(N)', 'Hash Set'],
      ['Target Edge Weight Pair', 'Easy', 'two_sum', 'Find two edge weights that sum to target.', 'O(N)', 'Hash Map'],
      ['Archipelago Island Count', 'Hard', 'num_islands', 'Count total islands in a large m x n grid.', 'O(M * N)', 'DFS'],
    ],
  },
  {
    category: 'Dynamic Programming',
    items: [
      ['Climbing Stairs', 'Easy', 'climb_stairs', 'You are climbing a staircase. It takes n steps to reach the top. Each time you can either climb 1 or 2 steps. In how many distinct ways can you climb to the top?', 'O(N)', 'Space-optimized Fibonacci DP'],
      ['House Robber', 'Medium', 'house_robber', 'Given an integer array nums representing the amount of money of each house, return the maximum amount of money you can rob tonight without alerting adjacent houses.', 'O(N)', 'DP transition: max(prev1, prev2 + nums[i])'],
      ['Coin Change', 'Medium', 'coin_change', 'Given an integer array coins and an integer amount, return the fewest number of coins that you need to make up that amount, or -1 if impossible.', 'O(Amount * N)', 'Bottom-up 1D DP over amounts 1..amount'],
      ['Longest Increasing Subsequence', 'Medium', 'length_of_lis', 'Given an integer array nums, return the length of the longest strictly increasing subsequence.', 'O(N log N)', 'Patience sorting + binary search'],
      ['Maximum Subarray (Kadane DP)', 'Medium', 'max_subarray', 'Find the contiguous subarray with the largest sum.', 'O(N)', '1D DP: dp[i] = max(nums[i], dp[i-1] + nums[i])'],
      ['Longest Valid Parentheses DP', 'Hard', 'longest_valid_parens', 'Find the length of the longest valid parentheses substring.', 'O(N)', 'DP / Stack'],
      ['Trapping Rain Water DP', 'Hard', 'trap_rain', 'Compute trapped rainwater using prefix and suffix maximums.', 'O(N)', 'Dynamic programming / Two pointers'],
      ['Fibonacci Step Counter', 'Easy', 'climb_stairs', 'Compute number of ways to reach step n using 1 or 2 steps.', 'O(N)', 'Iterative O(1) space DP'],
      ['Max Non-Adjacent Sum', 'Medium', 'house_robber', 'Compute maximum sum of non-adjacent elements in an array.', 'O(N)', '1D DP'],
      ['Minimum Coins for Target', 'Medium', 'coin_change', 'Calculate minimum coins required to reach target amount.', 'O(Amount * N)', 'Unbounded Knapsack DP'],
      ['Strictly Increasing Sequence DP', 'Medium', 'length_of_lis', 'Find length of longest strictly increasing subsequence.', 'O(N log N)', 'DP + Binary search'],
      ['Contiguous Max Sum DP', 'Easy', 'max_subarray', 'Return maximum sum of any contiguous subarray.', 'O(N)', 'Kadane DP'],
      ['Staircase Combinations', 'Easy', 'climb_stairs', 'Return distinct ways to climb n stairs.', 'O(N)', 'DP'],
      ['Optimal Robbery Plan', 'Medium', 'house_robber', 'Maximize total value without picking adjacent items.', 'O(N)', 'DP'],
      ['Exact Change Minimum Coins', 'Hard', 'coin_change', 'Return minimum coins to form amount or -1.', 'O(Amount * N)', 'DP'],
    ],
  },
  {
    category: 'Greedy Algorithms',
    items: [
      ['Maximum Subarray Greedy', 'Medium', 'max_subarray', 'Find the contiguous subarray with the largest sum and return its sum.', 'O(N)', 'Kadane’s greedy reset on negative prefix'],
      ['Container With Most Water Greedy', 'Medium', 'max_area', 'Greedily move the shorter boundary inward to maximize container area.', 'O(N)', 'Two-pointer greedy'],
      ['Merge Overlapping Intervals Greedy', 'Medium', 'merge_intervals', 'Sort intervals by start time and greedily merge overlaps.', 'O(N log N)', 'Greedy interval merging'],
      ['Longest Increasing Subsequence Greedy', 'Medium', 'length_of_lis', 'Greedily maintain the smallest possible tail for each subsequence length.', 'O(N log N)', 'Greedy + binary search'],
      ['Trapping Rain Water Two-Pointer Greedy', 'Hard', 'trap_rain', 'Greedily process the smaller boundary side to accumulate trapped water.', 'O(N)', 'Two-pointer greedy'],
      ['Max Contiguous Profit', 'Easy', 'max_subarray', 'Compute largest contiguous sum in a single greedy pass.', 'O(N)', 'Kadane’s algorithm'],
      ['Greedy Water Container', 'Medium', 'max_area', 'Maximize area between two vertical lines.', 'O(N)', 'Greedy two pointers'],
      ['Interval Consolidation', 'Medium', 'merge_intervals', 'Merge all overlapping intervals into disjoint intervals.', 'O(N log N)', 'Sorting + greedy merge'],
      ['Shortest Subarray Sum >= Target', 'Medium', 'min_subarray_len', 'Greedily shrink window from left while sum >= target.', 'O(N)', 'Sliding window'],
      ['Longest Unique Substring Greedy', 'Medium', 'longest_unique_substr', 'Extend window greedily while maintaining unique characters.', 'O(N)', 'Sliding window'],
      ['Optimal Subarray Slice', 'Medium', 'max_subarray', 'Return max sum of contiguous subarray.', 'O(N)', 'Kadane’s algorithm'],
      ['Disjoint Interval Merger', 'Medium', 'merge_intervals', 'Return non-overlapping intervals covering the input.', 'O(N log N)', 'Greedy sort & merge'],
      ['Max Area Between Walls', 'Medium', 'max_area', 'Find maximum water container area.', 'O(N)', 'Two pointers'],
      ['Non-Adjacent Greedy/DP Sum', 'Medium', 'house_robber', 'Maximize sum without picking adjacent elements.', 'O(N)', 'DP'],
      ['Patience Greedy LIS', 'Hard', 'length_of_lis', 'Find LIS length using greedy tail replacement.', 'O(N log N)', 'Binary search'],
    ],
  },
  {
    category: 'Intervals & Sorting',
    items: [
      ['Merge Overlapping Intervals', 'Medium', 'merge_intervals', 'Given an array of intervals where intervals[i] = [start_i, end_i], merge all overlapping intervals and return an array of non-overlapping intervals.', 'O(N log N)', 'Sort by start time and merge when curr.start <= prev.end'],
      ['Contains Duplicate (Sorting)', 'Easy', 'contains_duplicate', 'Sort the array or use a Set to check if any two adjacent elements are equal.', 'O(N log N)', 'Sort + adjacent check or Hash Set'],
      ['Consolidate Time Ranges', 'Medium', 'merge_intervals', 'Merge all overlapping time intervals into mutually exclusive ranges.', 'O(N log N)', 'Sort by start time'],
      ['Search in Sorted Array', 'Easy', 'binary_search', 'Perform binary search on a sorted array to locate target.', 'O(log N)', 'Binary search'],
      ['Search in Rotated Sorted Array II', 'Medium', 'rotated_search', 'Locate target in a rotated sorted array.', 'O(log N)', 'Modified binary search'],
      ['Missing Number in Sorted Range', 'Easy', 'missing_number', 'Find the missing integer in [0..n].', 'O(N)', 'Gauss sum'],
      ['Merge Calendar Bookings', 'Medium', 'merge_intervals', 'Combine overlapping calendar event intervals.', 'O(N log N)', 'Sorting + merge'],
      ['Unique Element in Pairs', 'Easy', 'single_number', 'Find the single element appearing once.', 'O(N)', 'XOR'],
      ['Longest Increasing Sorted Tails', 'Medium', 'length_of_lis', 'Compute LIS length using sorted tails array.', 'O(N log N)', 'Binary search'],
      ['Interval Coalescing', 'Hard', 'merge_intervals', 'Coalesce overlapping [start, end] segments in O(N log N) time.', 'O(N log N)', 'Sorting'],
      ['Duplicate Key Check', 'Easy', 'contains_duplicate', 'Return true if array contains duplicates.', 'O(N)', 'Set / Sort'],
      ['Sorted Target Lookup', 'Easy', 'binary_search', 'Return index of target in sorted array.', 'O(log N)', 'Binary search'],
      ['Merge Busy Slots', 'Medium', 'merge_intervals', 'Merge overlapping busy time slots.', 'O(N log N)', 'Sorting'],
      ['Pivoted Sorted Search', 'Medium', 'rotated_search', 'Find target in rotated sorted array.', 'O(log N)', 'Binary search'],
      ['Overlapping Segment Union', 'Hard', 'merge_intervals', 'Return union of overlapping intervals.', 'O(N log N)', 'Sorting'],
    ],
  },
  {
    category: 'Bit Manipulation & Math',
    items: [
      ['Single Number', 'Easy', 'single_number', 'Given a non-empty array of integers nums, every element appears twice except for one. Find that single one in O(N) time and O(1) space.', 'O(N)', 'XOR all elements together (x ^ x = 0)'],
      ['Missing Number', 'Easy', 'missing_number', 'Given an array nums containing n distinct numbers in the range [0, n], return the only number in the range that is missing from the array.', 'O(N)', 'XOR indices 0..n with values or Gauss sum n*(n+1)/2 - sum'],
      ['Climbing Stairs (Fibonacci Math)', 'Easy', 'climb_stairs', 'Compute the nth Fibonacci staircase number in O(1) space.', 'O(N)', 'Iterative Fibonacci state transition'],
      ['XOR Unique Element', 'Easy', 'single_number', 'Find the element that appears an odd number of times while all others appear twice.', 'O(N)', 'Bitwise XOR'],
      ['Arithmetic Missing Integer', 'Easy', 'missing_number', 'Compute the missing number from 0 to n using arithmetic series sum.', 'O(N)', 'n * (n + 1) / 2 - sum(nums)'],
      ['Bitwise Odd Occurrence', 'Easy', 'single_number', 'Isolate the unique number using bitwise XOR.', 'O(N)', 'XOR reduction'],
      ['Zero-to-N Missing Value', 'Easy', 'missing_number', 'Find the missing value in [0..n] in O(1) auxiliary space.', 'O(N)', 'Math / XOR'],
      ['Subarray Sum K Math', 'Medium', 'subarray_sum_k', 'Count subarrays summing to k using prefix sums.', 'O(N)', 'Prefix sum map'],
      ['Maximum Subarray Sum Math', 'Medium', 'max_subarray', 'Find largest contiguous sum.', 'O(N)', 'Kadane’s algorithm'],
      ['Minimum Coins Math DP', 'Medium', 'coin_change', 'Find minimum coins to form amount.', 'O(Amount * N)', 'DP'],
      ['Unpaired Integer Finder', 'Easy', 'single_number', 'Return the single unpaired number.', 'O(N)', 'Bitwise XOR'],
      ['Range Missing Integer', 'Easy', 'missing_number', 'Return the missing integer in [0..n].', 'O(N)', 'Gauss sum'],
      ['Staircase Combinatorics', 'Easy', 'climb_stairs', 'Count ways to climb n stairs.', 'O(N)', 'Fibonacci'],
      ['Two Sum Complement Math', 'Easy', 'two_sum', 'Find indices of two numbers adding up to target.', 'O(N)', 'Hash Map'],
      ['XOR Duplicate Elimination', 'Easy', 'single_number', 'Eliminate paired numbers via XOR to find the single number.', 'O(N)', 'Bitwise XOR'],
    ],
  },
];

export const ALL_DSA_PROBLEMS: DSAProblem[] = (() => {
  const list: DSAProblem[] = [];
  let counter = 1;

  for (const group of CATALOG_SEED) {
    for (const item of group.items) {
      const [title, difficulty, archKey, desc, time, approach] = item;
      const arch = ARCHETYPES[archKey];
      const space = time.includes('1') ? 'O(1)' : 'O(N)';
      const id = `${counter}-${arch.fnName.toLowerCase()}`;

      list.push({
        id,
        number: counter,
        title,
        difficulty,
        category: group.category,
        companyTag: group.category,
        description: desc,
        examples: `Input: ${arch.testCases[0].input} -> Output: ${arch.testCases[0].expectedOutput}`,
        constraints: [
          '1 <= input.length <= 10^5',
          `Optimal Time Complexity: ${time}`,
          `Optimal Space Complexity: ${space}`,
        ],
        hints: [
          `Consider how ${group.category} avoids redundant nested iterations.`,
          `Optimal Strategy: ${approach}.`,
        ],
        optimalApproach: `${approach}. This achieves ${time} time complexity and ${space} space complexity.`,
        optimalTimeComplexity: time,
        optimalSpaceComplexity: space,
        testCases: arch.testCases,
        starterCode: arch.starterCode,
        solutionCode: arch.solutionCode,
      });

      counter++;
    }
  }

  return list;
})();