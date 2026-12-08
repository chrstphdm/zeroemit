process TREAT {
    input:
    val x

    """
    echo ${x}
    """
}

workflow {
    TREAT(channel.of(1))
}
