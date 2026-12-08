include { TREAT } from '../valid/modules/treat'
include { TREAT } from '../valid/modules/treat'

def clean(x) {
    return x
}

process clean {
    input:
    val x

    script:
    """
    echo ${x}
    """
}

workflow {
    println(clean(1))
}
