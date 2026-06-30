/**
 * Test script to verify department filtering is working correctly
 * This simulates the filtering logic used in cardController.ts
 */

const testCases = [
  {
    name: 'HR Teaching - Reissue Requests',
    entity: 'employee',
    departmentType: 'HR_TEACHING',
    type: 'reissue',
    expectedWhere: {
      status: 'rejected',
      rejectedById: 'USER_ID',
      employeeId: { not: null },
      employee: {
        hrTeachingStaffRoles: {
          some: {}
        }
      }
    }
  },
  {
    name: 'HR Non-Teaching - Reissue Requests',
    entity: 'employee',
    departmentType: 'HR_NON_TEACHING',
    type: 'reissue',
    expectedWhere: {
      status: 'rejected',
      rejectedById: 'USER_ID',
      employeeId: { not: null },
      employee: {
        hrNonTeachingStaffRoles: {
          some: {}
        }
      }
    }
  },
  {
    name: 'HR Teaching - Detail Update Requests',
    entity: 'employee',
    departmentType: 'HR_TEACHING',
    type: 'detail_update',
    expectedWhere: {
      status: 'rejected',
      rejectedById: 'USER_ID',
      employeeId: { not: null },
      employee: {
        hrTeachingStaffRoles: {
          some: {}
        }
      }
    }
  },
  {
    name: 'HR Non-Teaching - Detail Update Requests',
    entity: 'employee',
    departmentType: 'HR_NON_TEACHING',
    type: 'detail_update',
    expectedWhere: {
      status: 'rejected',
      rejectedById: 'USER_ID',
      employeeId: { not: null },
      employee: {
        hrNonTeachingStaffRoles: {
          some: {}
        }
      }
    }
  }
]

function buildWhereClause(entity, departmentType, type) {
  const userId = 'USER_ID'
  
  // Build entity filter
  const entityFilter = entity === 'student' 
    ? { studentId: { not: null } }
    : entity === 'employee'
    ? { employeeId: { not: null } }
    : {}

  // Build department filter for employees
  let departmentFilter = {}
  if (departmentType && entity === 'employee') {
    if (departmentType === 'HR_TEACHING') {
      departmentFilter = {
        employee: {
          hrTeachingStaffRoles: {
            some: {}
          }
        }
      }
    } else if (departmentType === 'HR_NON_TEACHING') {
      departmentFilter = {
        employee: {
          hrNonTeachingStaffRoles: {
            some: {}
          }
        }
      }
    }
  }

  return {
    status: 'rejected',
    rejectedById: userId,
    ...entityFilter,
    ...departmentFilter
  }
}

console.log('Testing Department Filtering Logic\n')
console.log('=' .repeat(60))

testCases.forEach((testCase, index) => {
  const result = buildWhereClause(testCase.entity, testCase.departmentType, testCase.type)
  const expected = testCase.expectedWhere
  
  const passed = JSON.stringify(result) === JSON.stringify(expected)
  
  console.log(`\nTest ${index + 1}: ${testCase.name}`)
  console.log('Status:', passed ? '✅ PASSED' : '❌ FAILED')
  
  if (!passed) {
    console.log('\nExpected:')
    console.log(JSON.stringify(expected, null, 2))
    console.log('\nGot:')
    console.log(JSON.stringify(result, null, 2))
  } else {
    console.log('Filter:', JSON.stringify(result, null, 2))
  }
})

console.log('\n' + '='.repeat(60))
console.log('Summary: All tests should pass ✅\n')
